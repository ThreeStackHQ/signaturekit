export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { eq, and, lt, inArray, isNotNull, sql } from "drizzle-orm";
import { signRequests } from "@signaturekit/db";
import { db } from "@/lib/db";
import { deleteObject } from "@/lib/r2";
import { fireWebhook } from "@/lib/webhooks";
import { env } from "@/lib/env";
import { timingSafeEqual } from "crypto";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.replace("Bearer ", "");

  if (!token) {
    return NextResponse.json({ status: "fail", message: "Unauthorized" }, { status: 401 });
  }

  const expected = env().CRON_SECRET;
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json({ status: "fail", message: "Unauthorized" }, { status: 401 });
  }

  // 1. Expire pending requests past their expiresAt
  const now = new Date();
  const expiredRows = await db()
    .update(signRequests)
    .set({ status: "expired" })
    .where(
      and(eq(signRequests.status, "pending"), lt(signRequests.expiresAt, now))
    )
    .returning();

  for (const sr of expiredRows) {
    fireWebhook(sr.workspaceId, "document.expired", {
      requestId: sr.id,
      signerEmail: sr.signerEmail,
      signerName: sr.signerName,
      expiresAt: sr.expiresAt.toISOString(),
    }).catch(() => {});
  }

  // 2. Clean up old signed/declined/voided PDFs (90 days)
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

  const oldRows = await db()
    .select()
    .from(signRequests)
    .where(
      and(
        lt(signRequests.createdAt, ninetyDaysAgo),
        inArray(signRequests.status, ["signed", "declined", "voided"]),
        isNotNull(signRequests.signedPdfR2Key)
      )
    );

  let cleaned = 0;
  for (const sr of oldRows) {
    if (sr.signedPdfR2Key) {
      await deleteObject(sr.signedPdfR2Key).catch(() => {});
    }
    if (sr.documentR2Key) {
      await deleteObject(sr.documentR2Key).catch(() => {});
    }

    await db()
      .update(signRequests)
      .set({ signedPdfR2Key: null, signedPdfUrl: null, documentR2Key: null })
      .where(eq(signRequests.id, sr.id));

    cleaned++;
  }

  return NextResponse.json({
    status: "success",
    data: { expired: expiredRows.length, cleaned },
  });
}
