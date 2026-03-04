import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { signRequests } from "@signaturekit/db";
import { fireWebhooks } from "@/lib/webhooks";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;

  const [sr] = await db()
    .select()
    .from(signRequests)
    .where(eq(signRequests.token, token))
    .limit(1);

  if (!sr) {
    return NextResponse.json(
      { status: "fail", message: "Sign request not found" },
      { status: 404 },
    );
  }

  if (sr.status !== "pending") {
    return NextResponse.json(
      { status: "fail", message: `Request is ${sr.status}` },
      { status: 400 },
    );
  }

  await db()
    .update(signRequests)
    .set({ status: "declined", declinedAt: new Date() })
    .where(eq(signRequests.id, sr.id));

  fireWebhooks(
    sr.workspaceId,
    "document.declined",
    {
      requestId: sr.id,
      documentTitle: sr.documentTitle,
      signerEmail: sr.signerEmail,
      signerName: sr.signerName,
    },
    sr.id,
  ).catch(console.error);

  return NextResponse.json({ status: "success" });
}
