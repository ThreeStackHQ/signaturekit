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

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ status: "fail", message: "Unauthorized" }, { status: 401 });
  }

  const workspaceId = await getWorkspaceId(session.user.id);
  if (!workspaceId) {
    return NextResponse.json({ status: "fail", message: "No workspace" }, { status: 404 });
  }

  const rows = await db()
    .select()
    .from(webhooks)
    .where(eq(webhooks.workspaceId, workspaceId));

  // Mask webhook secrets — never expose full secrets in list responses
  const masked = rows.map((wh) => ({
    ...wh,
    secret: wh.secret.slice(0, 4) + "••••" + wh.secret.slice(-4),
  }));

  return NextResponse.json({ status: "success", data: masked });
}

const createSchema = z.object({
  url: z.string().url(),
  secret: z.string().min(16).max(64),
  events: z.array(z.string().min(1)).min(1),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ status: "fail", message: "Unauthorized" }, { status: 401 });
  }

  const workspaceId = await getWorkspaceId(session.user.id);
  if (!workspaceId) {
    return NextResponse.json({ status: "fail", message: "No workspace" }, { status: 404 });
  }

  const body: unknown = await request.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "fail", message: "Validation failed", errors: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const [webhook] = await db()
    .insert(webhooks)
    .values({ workspaceId, ...parsed.data })
    .returning();

  return NextResponse.json({ status: "success", data: webhook }, { status: 201 });
}
