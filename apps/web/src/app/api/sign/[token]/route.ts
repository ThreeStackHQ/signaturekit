export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { signRequests } from "@signaturekit/db";
import { db } from "@/lib/db";
import { getSignedUrl } from "@/lib/r2";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  // Rate limit: 30 requests per minute per IP
  const ip = getClientIp(_request);
  const rl = rateLimit(`sign:${ip}`, 30, 60_000);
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
      { status: "fail", message: "Signing request not found" },
      { status: 404 }
    );
  }

  if (sr.status !== "pending") {
    return NextResponse.json(
      { status: "fail", message: `This document has been ${sr.status}` },
      { status: 410 }
    );
  }

  if (sr.expiresAt < new Date()) {
    return NextResponse.json(
      { status: "fail", message: "This signing request has expired" },
      { status: 410 }
    );
  }

  let documentUrl: string | null = null;
  if (sr.documentR2Key) {
    documentUrl = await getSignedUrl(sr.documentR2Key, 900);
  }

  return NextResponse.json({
    status: "success",
    data: {
      signerName: sr.signerName,
      signerEmail: sr.signerEmail,
      documentUrl,
      fields: sr.fields,
      status: sr.status,
      expiresAt: sr.expiresAt.toISOString(),
    },
  });
}
