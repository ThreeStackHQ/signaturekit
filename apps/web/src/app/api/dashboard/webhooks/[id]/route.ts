export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { webhooks, workspaceMembers } from "@signaturekit/db";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

async function getWorkspaceId(userId: string): Promise<string | null> {
  const [membership] = await db()
    .select({ workspaceId: workspaceMembers.workspaceId })
    .from(workspaceMembers)
    .where(eq(workspaceMembers.userId, userId))
    .limit(1);
  return membership?.workspaceId ?? null;
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ status: "fail", message: "Unauthorized" }, { status: 401 });
  }

  const workspaceId = await getWorkspaceId(session.user.id);
  if (!workspaceId) {
    return NextResponse.json({ status: "fail", message: "No workspace" }, { status: 404 });
  }

  const { id } = await params;

  const deleted = await db()
    .delete(webhooks)
    .where(and(eq(webhooks.id, id), eq(webhooks.workspaceId, workspaceId)))
    .returning();

  if (deleted.length === 0) {
    return NextResponse.json({ status: "fail", message: "Not found" }, { status: 404 });
  }

  return new NextResponse(null, { status: 204 });
}

const patchSchema = z.object({
  active: z.boolean(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ status: "fail", message: "Unauthorized" }, { status: 401 });
  }

  const workspaceId = await getWorkspaceId(session.user.id);
  if (!workspaceId) {
    return NextResponse.json({ status: "fail", message: "No workspace" }, { status: 404 });
  }

  const { id } = await params;
  const body: unknown = await request.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ status: "fail", message: "Validation failed" }, { status: 422 });
  }

  const [updated] = await db()
    .update(webhooks)
    .set({ active: parsed.data.active })
    .where(and(eq(webhooks.id, id), eq(webhooks.workspaceId, workspaceId)))
    .returning();

  if (!updated) {
    return NextResponse.json({ status: "fail", message: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ status: "success", data: updated });
}
