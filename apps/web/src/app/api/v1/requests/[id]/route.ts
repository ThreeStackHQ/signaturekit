export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { signRequests } from "@signaturekit/db";
import { authenticateApiKey } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getSignedUrl } from "@/lib/r2";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const apiKey = await authenticateApiKey(request);
  if (!apiKey) {
    return NextResponse.json(
      { status: "fail", message: "Invalid or missing API key" },
      { status: 401 }
    );
  }

  const { id } = await params;

  const [sr] = await db()
    .select()
    .from(signRequests)
    .where(
      and(
        eq(signRequests.id, id),
        eq(signRequests.workspaceId, apiKey.workspaceId)
      )
    )
    .limit(1);

  if (!sr) {
    return NextResponse.json(
      { status: "fail", message: "Not found" },
      { status: 404 }
    );
  }

  let signedPdfUrl: string | null = null;
  if (sr.status === "signed" && sr.signedPdfR2Key) {
    signedPdfUrl = await getSignedUrl(sr.signedPdfR2Key, 900);
  }

  return NextResponse.json({
    status: "success",
    data: {
      requestId: sr.id,
      status: sr.status,
      signerEmail: sr.signerEmail,
      signerName: sr.signerName,
      signedPdfUrl,
      createdAt: sr.createdAt.toISOString(),
      expiresAt: sr.expiresAt.toISOString(),
      signedAt: sr.signedAt?.toISOString() ?? null,
    },
  });
}
