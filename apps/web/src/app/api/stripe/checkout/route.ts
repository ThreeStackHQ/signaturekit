export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { workspaceMembers } from "@signaturekit/db";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { stripe } from "@/lib/stripe";
import { env } from "@/lib/env";

const checkoutSchema = z.object({
  plan: z.enum(["indie", "pro"]),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ status: "fail", message: "Unauthorized" }, { status: 401 });
  }

  const [membership] = await db()
    .select({ workspaceId: workspaceMembers.workspaceId })
    .from(workspaceMembers)
    .where(eq(workspaceMembers.userId, session.user.id))
    .limit(1);

  if (!membership) {
    return NextResponse.json({ status: "fail", message: "No workspace" }, { status: 404 });
  }

  const body: unknown = await request.json();
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ status: "fail", message: "Validation failed" }, { status: 422 });
  }

  const e = env();
  const priceId =
    parsed.data.plan === "indie" ? e.STRIPE_PRICE_INDIE : e.STRIPE_PRICE_PRO;

  const checkoutSession = await stripe().checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${e.NEXTAUTH_URL}/dashboard?upgraded=true`,
    cancel_url: `${e.NEXTAUTH_URL}/dashboard/billing`,
    metadata: { workspaceId: membership.workspaceId },
  });

  return NextResponse.json({
    status: "success",
    data: { url: checkoutSession.url },
  });
}
