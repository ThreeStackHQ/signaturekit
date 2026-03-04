export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { apiKeys, workspaceMembers } from "@signaturekit/db";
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

  const [updated] = await db()
    .update(apiKeys)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(apiKeys.id, id),
        eq(apiKeys.workspaceId, membership.workspaceId)
      )
    )
    .returning();

  if (!updated) {
    return NextResponse.json({ status: "fail", message: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ status: "success", data: { success: true } });
}
