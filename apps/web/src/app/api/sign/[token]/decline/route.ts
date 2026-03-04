export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { signRequests } from "@signaturekit/db";
import { db } from "@/lib/db";
import { fireWebhook } from "@/lib/webhooks";
import { sendDeclinedNotification } from "@/lib/email";

const declineSchema = z.object({
  reason: z.string().max(1000).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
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

  if (sr.status !== "pending") {
    return NextResponse.json(
      { status: "fail", message: `Document already ${sr.status}` },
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
