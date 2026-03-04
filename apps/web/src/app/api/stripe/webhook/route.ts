import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { env } from "@/lib/env";
import { db } from "@/lib/db";
import { workspaces, subscriptions } from "@signaturekit/db";
import { eq } from "drizzle-orm";
import type Stripe from "stripe";

const planLimits: Record<string, number> = {
  free: 3,
  indie: 50,
  pro: 999999,
};

export async function POST(request: NextRequest) {
  const body = await request.text();
  const sig = request.headers.get("stripe-signature");

  if (!sig) {
    return NextResponse.json(
      { status: "fail", message: "Missing signature" },
      { status: 400 },
    );
  }

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(
      body,
      sig,
      env().STRIPE_WEBHOOK_SECRET,
    );
  } catch {
    return NextResponse.json(
      { status: "fail", message: "Invalid signature" },
      { status: 400 },
    );
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const workspaceId = session.metadata?.workspaceId;
      const plan = session.metadata?.plan as "indie" | "pro" | undefined;

      if (!workspaceId || !plan) break;

      await db()
        .update(workspaces)
        .set({ plan, requestLimit: planLimits[plan] ?? 3 })
        .where(eq(workspaces.id, workspaceId));

      const subscription = await stripe().subscriptions.retrieve(
        session.subscription as string,
      );

      // Stripe v20 types may not expose current_period_end directly on Subscription
      const periodEnd = (subscription as unknown as { current_period_end: number }).current_period_end;

      await db()
        .insert(subscriptions)
        .values({
          workspaceId,
          stripeCustomerId: session.customer as string,
          stripeSubscriptionId: subscription.id,
          plan,
          status: "active",
          currentPeriodEnd: new Date(periodEnd * 1000),
        })
        .onConflictDoUpdate({
          target: subscriptions.workspaceId,
          set: {
            stripeCustomerId: session.customer as string,
            stripeSubscriptionId: subscription.id,
            plan,
            status: "active",
            currentPeriodEnd: new Date(periodEnd * 1000),
          },
        });

      break;
    }

    case "customer.subscription.updated": {
      const sub = event.data.object as Stripe.Subscription;
      const subPeriodEnd = (sub as unknown as { current_period_end: number }).current_period_end;
      const [existing] = await db()
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.stripeSubscriptionId, sub.id))
        .limit(1);

      if (existing) {
        const status =
          sub.status === "active"
            ? "active"
            : sub.status === "past_due"
              ? "past_due"
              : sub.status === "canceled"
                ? "canceled"
                : "active";

        await db()
          .update(subscriptions)
          .set({
            status,
            currentPeriodEnd: new Date(subPeriodEnd * 1000),
          })
          .where(eq(subscriptions.id, existing.id));
      }
      break;
    }

    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const [existing] = await db()
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.stripeSubscriptionId, sub.id))
        .limit(1);

      if (existing) {
        await db()
          .update(subscriptions)
          .set({ status: "canceled" })
          .where(eq(subscriptions.id, existing.id));

        await db()
          .update(workspaces)
          .set({ plan: "free", requestLimit: 3 })
          .where(eq(workspaces.id, existing.workspaceId));
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}
