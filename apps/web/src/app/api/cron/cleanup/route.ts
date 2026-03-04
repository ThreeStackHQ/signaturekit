import { NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";
import { db } from "@/lib/db";
import { signRequests } from "@signaturekit/db";
import { eq, and, lt, inArray } from "drizzle-orm";
import { deleteFromR2 } from "@/lib/r2";
import { fireWebhooks } from "@/lib/webhooks";
import crypto from "node:crypto";

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const expectedToken = `Bearer ${env().CRON_SECRET}`;

  if (
    !authHeader ||
    !crypto.timingSafeEqual(
      Buffer.from(authHeader),
      Buffer.from(expectedToken),
    )
  ) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized" },
      { status: 401 },
    );
  }

  const now = new Date();

  // Expire pending requests past their expiry
  const expired = await db()
    .update(signRequests)
    .set({ status: "expired" })
    .where(
      and(
        eq(signRequests.status, "pending"),
        lt(signRequests.expiresAt, now),
      ),
    )
    .returning({
      id: signRequests.id,
      workspaceId: signRequests.workspaceId,
      documentTitle: signRequests.documentTitle,
    });

  for (const sr of expired) {
    fireWebhooks(
      sr.workspaceId,
      "document.expired",
      { requestId: sr.id, documentTitle: sr.documentTitle },
      sr.id,
    ).catch(console.error);
  }

  // Cleanup old signed/declined requests (90 days)
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 90);

  const oldRequests = await db()
    .select({
      id: signRequests.id,
      r2KeyOriginal: signRequests.r2KeyOriginal,
      r2KeySigned: signRequests.r2KeySigned,
    })
    .from(signRequests)
    .where(
      and(
        inArray(signRequests.status, ["signed", "declined"]),
        lt(signRequests.createdAt, cutoff),
      ),
    );

  let cleaned = 0;
  for (const sr of oldRequests) {
    try {
      if (sr.r2KeyOriginal) await deleteFromR2(sr.r2KeyOriginal);
      if (sr.r2KeySigned) await deleteFromR2(sr.r2KeySigned);

      await db()
        .update(signRequests)
        .set({ r2KeyOriginal: null, r2KeySigned: null })
        .where(eq(signRequests.id, sr.id));

      cleaned++;
    } catch (err) {
      console.error(`Failed to cleanup ${sr.id}:`, err);
    }
  }

  return NextResponse.json({
    status: "success",
    data: { expired: expired.length, cleaned },
  });
}
