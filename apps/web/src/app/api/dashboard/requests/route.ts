export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { eq, and, desc, sql } from "drizzle-orm";
import { signRequests, workspaceMembers } from "@signaturekit/db";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(request: Request) {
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

  const url = new URL(request.url);
  const page = Math.max(1, parseInt(url.searchParams.get("page") ?? "1", 10));
  const status = url.searchParams.get("status");
  const limit = 20;
  const offset = (page - 1) * limit;

  const conditions = [eq(signRequests.workspaceId, membership.workspaceId)];
  if (
    status &&
    ["pending", "signed", "declined", "expired", "voided"].includes(status)
  ) {
    conditions.push(
      eq(signRequests.status, status as "pending" | "signed" | "declined" | "expired" | "voided")
    );
  }

  const rows = await db()
    .select()
    .from(signRequests)
    .where(and(...conditions))
    .orderBy(desc(signRequests.createdAt))
    .limit(limit)
    .offset(offset);

  return NextResponse.json({ status: "success", data: rows, page, limit });
}
