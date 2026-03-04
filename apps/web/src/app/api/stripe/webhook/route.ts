export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { subscriptions, workspaces } from "@signaturekit/db";
import { db } from "@/lib/db";
import { stripe } from "@/lib/stripe";
import { env } from "@/lib/env";
import type Stripe from "stripe";

const PLAN_LIMITS: Record<string, number> = {
  free: 3,
  indie: 50,
  pro: 999999,
};

export async function POST(request: Request) {
  const rawBody = await request.text();
  const sig = request.headers.get("stripe-signature");
  if (!sig) {
    return NextResponse.json({ status: "fail", message: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(rawBody, sig, env().STRIPE_WEBHOOK_SECRET);
  } catch {
    return NextResponse.json({ status: "fail", message: "Invalid signature" }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const workspaceId = session.metadata?.workspaceId;
      if (!workspaceId || !session.subscription || !session.customer) break;

      const subscriptionId =
        typeof session.subscription === "string"
          ? session.subscription
          : session.subscription.id;
      const customerId =
        typeof session.customer === "string"
          ? session.customer
          : session.customer.id;

      const sub = await stripe().subscriptions.retrieve(subscriptionId);
      const firstItem = sub.items.data[0];
      const priceId = firstItem?.price?.id ?? "";
      const periodEnd = firstItem?.current_period_end ?? Math.floor(Date.now() / 1000);
      const e = env();
      const plan =
        priceId === e.STRIPE_PRICE_PRO
          ? "pro"
          : priceId === e.STRIPE_PRICE_INDIE
            ? "indie"
            : "free";

      await db()
        .insert(subscriptions)
        .values({
          workspaceId,
          stripeCustomerId: customerId,
          stripePriceId: priceId,
          stripeSubscriptionId: subscriptionId,
          status: sub.status,
          plan,
          currentPeriodEnd: new Date(periodEnd * 1000),
        })
        .onConflictDoUpdate({
          target: subscriptions.workspaceId,
          set: {
            stripeCustomerId: customerId,
            stripePriceId: priceId,
            stripeSubscriptionId: subscriptionId,
            status: sub.status,
            plan,
            currentPeriodEnd: new Date(periodEnd * 1000),
            updatedAt: new Date(),
          },
        });

      await db()
        .update(workspaces)
        .set({
          plan,
          requestLimit: PLAN_LIMITS[plan] ?? 3,
          stripeCustomerId: customerId,
          updatedAt: new Date(),
        })
        .where(eq(workspaces.id, workspaceId));

      break;
    }

    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const subId = sub.id;

      const [existing] = await db()
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.stripeSubscriptionId, subId))
        .limit(1);

      if (!existing) break;

      const subItem = sub.items.data[0];
      const priceId = subItem?.price?.id ?? "";
      const subPeriodEnd = subItem?.current_period_end ?? Math.floor(Date.now() / 1000);
      const e = env();
      const plan =
        event.type === "customer.subscription.deleted"
          ? "free"
          : priceId === e.STRIPE_PRICE_PRO
            ? "pro"
            : priceId === e.STRIPE_PRICE_INDIE
              ? "indie"
              : "free";

      await db()
        .update(subscriptions)
        .set({
          status: sub.status,
          plan,
          stripePriceId: priceId,
          currentPeriodEnd: new Date(subPeriodEnd * 1000),
          cancelAtPeriodEnd: sub.cancel_at_period_end,
          updatedAt: new Date(),
        })
        .where(eq(subscriptions.stripeSubscriptionId, subId));

      await db()
        .update(workspaces)
        .set({
          plan,
          requestLimit: PLAN_LIMITS[plan] ?? 3,
          updatedAt: new Date(),
        })
        .where(eq(workspaces.id, existing.workspaceId));

      break;
    }
  }

  return NextResponse.json({ received: true });
}
