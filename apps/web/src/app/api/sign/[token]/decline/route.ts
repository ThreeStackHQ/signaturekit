export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { signRequests } from "@signaturekit/db";
import { db } from "@/lib/db";
import { fireWebhook } from "@/lib/webhooks";
import { sendDeclinedNotification } from "@/lib/email";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

const declineSchema = z.object({
  reason: z.string().max(1000).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  // Rate limit: 10 decline attempts per minute per IP
  const ip = getClientIp(request);
  const rl = rateLimit(`sign-decline:${ip}`, 10, 60_000);
  if (rl.limited) {
    return NextResponse.json(
      { status: "fail", message: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.retryAfterMs / 1000)) } }
    );
  }

  const { token } = await params;

  const [sr] = await db()
    .select()
    .from(signRequests)
    .where(eq(signRequests.token, token))
    .limit(1);

  if (!sr) {
    return NextResponse.json(
      { status: "fail", message: "Not found" },
      { status: 404 }
    );
  }

  // Return 409 for already-signed documents
  if (sr.status === "signed") {
    return NextResponse.json(
      { status: "fail", message: "Document has already been signed" },
      { status: 409 }
    );
  }

  if (sr.status !== "pending") {
    return NextResponse.json(
      { status: "fail", message: `Document already ${sr.status}` },
      { status: 410 }
    );
  }

  // Check expiration
  if (sr.expiresAt < new Date()) {
    return NextResponse.json(
      { status: "fail", message: "Signing request has expired" },
      { status: 410 }
    );
  }

  const body: unknown = await request.json();
  const parsed = declineSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "fail", message: "Validation failed" },
      { status: 422 }
    );
  }

  const { reason } = parsed.data;

  await db()
    .update(signRequests)
    .set({
      status: "declined",
      declinedAt: new Date(),
      declineReason: reason ?? null,
    })
    .where(eq(signRequests.id, sr.id));

  // Send notification (fire and forget)
  sendDeclinedNotification(
    sr.signerEmail,
    sr.signerName,
    sr.id,
    reason
  ).catch(() => {});

  // Fire webhooks
  fireWebhook(sr.workspaceId, "document.declined", {
    requestId: sr.id,
    signerEmail: sr.signerEmail,
    signerName: sr.signerName,
    reason: reason ?? null,
  }).catch(() => {});

  return NextResponse.json({ status: "success", data: { success: true } });
}
