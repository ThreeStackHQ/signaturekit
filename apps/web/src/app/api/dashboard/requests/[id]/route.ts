export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { signRequests, workspaceMembers } from "@signaturekit/db";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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

  const { id } = await params;

  const [sr] = await db()
    .select()
    .from(signRequests)
    .where(
      and(
        eq(signRequests.id, id),
        eq(signRequests.workspaceId, membership.workspaceId)
      )
    )
    .limit(1);

  if (!sr) {
    return NextResponse.json({ status: "fail", message: "Not found" }, { status: 404 });
  }

  if (sr.status !== "pending") {
    return NextResponse.json(
      { status: "fail", message: "Can only void pending requests" },
      { status: 400 }
    );
  }

  await db()
    .update(signRequests)
    .set({ status: "voided" })
    .where(eq(signRequests.id, id));

  return NextResponse.json({ status: "success", data: { success: true } });
}
