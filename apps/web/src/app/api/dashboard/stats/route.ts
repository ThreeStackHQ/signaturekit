import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { signRequests, workspaces } from "@signaturekit/db";
import { eq, and, gte, sql } from "drizzle-orm";

export const GET = auth(async (req) => {
  if (!req.auth?.user) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized" },
      { status: 401 },
    );
  }

  const workspaceId = req.auth.user.workspaceId;
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [ws] = await db()
    .select({ plan: workspaces.plan, requestLimit: workspaces.requestLimit })
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId))
    .limit(1);

  const counts = await db()
    .select({
      status: signRequests.status,
      count: sql<number>`count(*)::int`,
    })
    .from(signRequests)
    .where(
      and(
        eq(signRequests.workspaceId, workspaceId),
        gte(signRequests.createdAt, startOfMonth),
      ),
    )
    .groupBy(signRequests.status);

  const stats: Record<string, number> = {
    total: 0,
    pending: 0,
    signed: 0,
    declined: 0,
    expired: 0,
    voided: 0,
  };

  for (const row of counts) {
    stats[row.status] = row.count;
    stats.total += row.count;
  }

  return NextResponse.json({
    status: "success",
    data: {
      plan: ws?.plan ?? "free",
      requestLimit: ws?.requestLimit ?? 3,
      requestsThisMonth: stats.total,
      ...stats,
    },
  });
});
