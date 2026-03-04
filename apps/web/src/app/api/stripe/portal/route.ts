export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { workspaceMembers, workspaces } from "@signaturekit/db";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { stripe } from "@/lib/stripe";
import { env } from "@/lib/env";

export async function POST() {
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

  const [ws] = await db()
    .select({ stripeCustomerId: workspaces.stripeCustomerId })
    .from(workspaces)
    .where(eq(workspaces.id, membership.workspaceId))
    .limit(1);

  if (!ws?.stripeCustomerId) {
    return NextResponse.json(
      { status: "fail", message: "No billing account. Subscribe first." },
      { status: 400 }
    );
  }

  const portalSession = await stripe().billingPortal.sessions.create({
    customer: ws.stripeCustomerId,
    return_url: `${env().NEXTAUTH_URL}/dashboard/billing`,
  });

  return NextResponse.json({
    status: "success",
    data: { url: portalSession.url },
  });
}
