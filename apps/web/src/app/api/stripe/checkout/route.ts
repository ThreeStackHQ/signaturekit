import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { stripe } from "@/lib/stripe";
import { env } from "@/lib/env";
import { z } from "zod";

const checkoutSchema = z.object({
  plan: z.enum(["indie", "pro"]),
});

export const POST = auth(async (req) => {
  if (!req.auth?.user) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized" },
      { status: 401 },
    );
  }

  const body: unknown = await req.json();
  const parsed = checkoutSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { status: "fail", message: "Invalid plan" },
      { status: 422 },
    );
  }

  const e = env();
  const priceId =
    parsed.data.plan === "indie" ? e.STRIPE_PRICE_INDIE : e.STRIPE_PRICE_PRO;

  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    payment_method_types: ["card"],
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${e.NEXTAUTH_URL}/dashboard/billing?success=true`,
    cancel_url: `${e.NEXTAUTH_URL}/dashboard/billing?canceled=true`,
    metadata: {
      workspaceId: req.auth.user.workspaceId,
      plan: parsed.data.plan,
    },
  });

  return NextResponse.json({
    status: "success",
    data: { url: session.url },
  });
});
