import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { webhooks } from "@signaturekit/db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import crypto from "node:crypto";

const validEvents = [
  "document.signed",
  "document.declined",
  "document.expired",
  "document.voided",
] as const;

const createWebhookSchema = z.object({
  url: z.string().url(),
  events: z.array(z.enum(validEvents)).min(1),
});

export const GET = auth(async (req) => {
  if (!req.auth?.user) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized" },
      { status: 401 },
    );
  }

  const list = await db()
    .select({
      id: webhooks.id,
      url: webhooks.url,
      events: webhooks.events,
      isActive: webhooks.isActive,
      createdAt: webhooks.createdAt,
    })
    .from(webhooks)
    .where(eq(webhooks.workspaceId, req.auth.user.workspaceId));

  return NextResponse.json({ status: "success", data: list });
});

export const POST = auth(async (req) => {
  if (!req.auth?.user) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized" },
      { status: 401 },
    );
  }

  const body: unknown = await req.json();
  const parsed = createWebhookSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { status: "fail", message: "Validation failed", errors: parsed.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const secret = crypto.randomBytes(32).toString("hex");

  const [webhook] = await db()
    .insert(webhooks)
    .values({
      workspaceId: req.auth.user.workspaceId,
      url: parsed.data.url,
      secret,
      events: parsed.data.events,
    })
    .returning();

  return NextResponse.json(
    { status: "success", data: { ...webhook, secret } },
    { status: 201 },
  );
});
