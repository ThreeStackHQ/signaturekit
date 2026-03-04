import { NextRequest, NextResponse } from "next/server";
import { validateApiKey } from "@/lib/api-key";
import { db } from "@/lib/db";
import { signRequests } from "@signaturekit/db";
import { eq, and } from "drizzle-orm";
import { getPresignedUrl } from "@/lib/r2";
import { fireWebhooks } from "@/lib/webhooks";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const apiKey = request.headers.get("X-API-Key");
  const workspace = await validateApiKey(apiKey);

  if (!workspace) {
    return NextResponse.json(
      { status: "fail", message: "Invalid or missing API key" },
      { status: 401 },
    );
  }

  const { id } = await params;

  const [sr] = await db()
    .select()
    .from(signRequests)
    .where(
      and(
        eq(signRequests.id, id),
        eq(signRequests.workspaceId, workspace.workspaceId),
      ),
    )
    .limit(1);

  if (!sr) {
    return NextResponse.json(
      { status: "fail", message: "Request not found" },
      { status: 404 },
    );
  }

  let downloadUrl: string | null = null;
  if (sr.status === "signed" && sr.r2KeySigned) {
    downloadUrl = await getPresignedUrl(sr.r2KeySigned, 900);
  }

  return NextResponse.json({
    status: "success",
    data: {
      id: sr.id,
      documentTitle: sr.documentTitle,
      signerEmail: sr.signerEmail,
      signerName: sr.signerName,
      status: sr.status,
      signedAt: sr.signedAt,
      createdAt: sr.createdAt,
      expiresAt: sr.expiresAt,
      downloadUrl,
    },
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const apiKey = request.headers.get("X-API-Key");
  const workspace = await validateApiKey(apiKey);

  if (!workspace) {
    return NextResponse.json(
      { status: "fail", message: "Invalid or missing API key" },
      { status: 401 },
    );
  }

  const { id } = await params;

  const [sr] = await db()
    .select()
    .from(signRequests)
    .where(
      and(
        eq(signRequests.id, id),
        eq(signRequests.workspaceId, workspace.workspaceId),
      ),
    )
    .limit(1);

  if (!sr) {
    return NextResponse.json(
      { status: "fail", message: "Request not found" },
      { status: 404 },
    );
  }

  if (sr.status !== "pending") {
    return NextResponse.json(
      { status: "fail", message: "Only pending requests can be voided" },
      { status: 400 },
    );
  }

  await db()
    .update(signRequests)
    .set({ status: "voided", voidedAt: new Date() })
    .where(eq(signRequests.id, id));

  fireWebhooks(
    workspace.workspaceId,
    "document.voided",
    { requestId: id, documentTitle: sr.documentTitle },
    id,
  ).catch(console.error);

  return new NextResponse(null, { status: 204 });
}
