export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { workspaceMembers } from "@signaturekit/db";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getWorkspaceTier } from "@/lib/tier";
import { env } from "@/lib/env";

export async function GET() {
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

  const tier = await getWorkspaceTier(membership.workspaceId);
  const e = env();

  return NextResponse.json({
    status: "success",
    data: {
      plan: tier.plan,
      requestCount: tier.requestCount,
      requestLimit: tier.requestLimit,
      checkoutUrls: {
        indie: `/api/stripe/checkout`,
        pro: `/api/stripe/checkout`,
      },
      stripePriceIndie: e.STRIPE_PRICE_INDIE,
      stripePricePro: e.STRIPE_PRICE_PRO,
    },
  });
}
