export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { workspaces, workspaceMembers } from "@signaturekit/db";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized" },
      { status: 401 }
    );
  }

  const { id } = await params;

  const [membership] = await db()
    .select()
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, id),
        eq(workspaceMembers.userId, session.user.id)
      )
    )
    .limit(1);

  if (!membership) {
    return NextResponse.json(
      { status: "fail", message: "Not found" },
      { status: 404 }
    );
  }

  const [workspace] = await db()
    .select()
    .from(workspaces)
    .where(eq(workspaces.id, id))
    .limit(1);

  return NextResponse.json({ status: "success", data: workspace });
}
