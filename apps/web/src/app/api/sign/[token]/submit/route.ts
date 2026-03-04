export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { signRequests } from "@signaturekit/db";
import { db } from "@/lib/db";
import { getSignedUrl, uploadBuffer } from "@/lib/r2";
import { fireWebhook } from "@/lib/webhooks";
import {
  sendSignedNotification,
  sendSignerReceipt,
} from "@/lib/email";

const submitSchema = z.object({
  signatureDataUrl: z.string().min(1),
  method: z.enum(["draw", "type", "upload"]),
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

  if (sr.expiresAt < new Date()) {
    return NextResponse.json(
      { status: "fail", message: "Signing request has expired" },
      { status: 410 }
    );
  }

  const body: unknown = await request.json();
  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "fail", message: "Validation failed", errors: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const { signatureDataUrl, method } = parsed.data;

  // Fetch original PDF from R2
  if (!sr.documentR2Key) {
    return NextResponse.json(
      { status: "fail", message: "Original document not found" },
      { status: 500 }
    );
  }

  const originalUrl = await getSignedUrl(sr.documentR2Key, 300);
  const pdfRes = await fetch(originalUrl);
  const pdfBuffer = await pdfRes.arrayBuffer();

  // Load and modify PDF with pdf-lib
  const pdfDoc = await PDFDocument.load(pdfBuffer);
  const pages = pdfDoc.getPages();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // Parse the base64 PNG from data URL
  const base64Match = signatureDataUrl.match(
    /^data:image\/png;base64,(.+)$/
  );
  const sigImageBytes = base64Match
    ? Buffer.from(base64Match[1], "base64")
    : null;

  const sigImage = sigImageBytes
    ? await pdfDoc.embedPng(sigImageBytes)
    : null;

  const fields = sr.fields as Array<{
    type: string;
    page: number;
    x: number;
    y: number;
    w: number;
    h: number;
  }>;

  for (const field of fields) {
    const pageIdx = field.page - 1;
    if (pageIdx < 0 || pageIdx >= pages.length) continue;
    const page = pages[pageIdx];
    const pageHeight = page.getHeight();

    if (
      (field.type === "signature" || field.type === "initials") &&
      sigImage
    ) {
      page.drawImage(sigImage, {
        x: field.x,
        y: pageHeight - field.y - field.h,
        width: field.w,
        height: field.h,
      });
    } else if (field.type === "date") {
      page.drawText(new Date().toLocaleDateString(), {
        x: field.x,
        y: pageHeight - field.y - field.h + 4,
        size: 12,
        font,
        color: rgb(0, 0, 0),
      });
    } else if (field.type === "text") {
      page.drawText(sr.signerName, {
        x: field.x,
        y: pageHeight - field.y - field.h + 4,
        size: 12,
        font,
        color: rgb(0, 0, 0),
      });
    }
  }

  // Add audit trail page
  const ip =
    request.headers.get("x-forwarded-for") ||
    request.headers.get("x-real-ip") ||
    "unknown";
  const ua = request.headers.get("user-agent") || "unknown";
  const signedAt = new Date();

  const auditPage = pdfDoc.addPage();
  const auditFont = await pdfDoc.embedFont(StandardFonts.Courier);
  const auditLines = [
    "AUDIT TRAIL",
    "",
    `Document ID: ${sr.id}`,
    `Signer: ${sr.signerName} <${sr.signerEmail}>`,
    `IP: ${ip}`,
    `Signed: ${signedAt.toISOString()}`,
    `Method: ${method}`,
  ];

  let yPos = auditPage.getHeight() - 60;
  for (const line of auditLines) {
    auditPage.drawText(line, {
      x: 50,
      y: yPos,
      size: line === "AUDIT TRAIL" ? 18 : 11,
      font: auditFont,
      color: rgb(0, 0, 0),
    });
    yPos -= line === "AUDIT TRAIL" ? 30 : 18;
  }

  // Save signed PDF
  const signedPdfBytes = await pdfDoc.save();
  const signedR2Key = `sign-requests/${sr.workspaceId}/${sr.id}/signed.pdf`;
  await uploadBuffer(signedR2Key, Buffer.from(signedPdfBytes), "application/pdf");

  // Update record
  await db()
    .update(signRequests)
    .set({
      status: "signed",
      signedAt,
      signedPdfR2Key: signedR2Key,
      signatureDataUrl,
      signatureMethod: method,
      ipAddress: ip,
      userAgent: ua,
    })
    .where(eq(signRequests.id, sr.id));

  // Generate signed PDF URL (7-day expiry)
  const signedPdfUrl = await getSignedUrl(signedR2Key, 7 * 24 * 60 * 60);

  await db()
    .update(signRequests)
    .set({ signedPdfUrl })
    .where(eq(signRequests.id, sr.id));

  // Send emails (fire and forget)
  sendSignedNotification(
    sr.signerEmail,
    sr.signerName,
    signedPdfUrl,
    sr.id
  ).catch(() => {});
  sendSignerReceipt(sr.signerEmail, sr.signerName, sr.id).catch(() => {});

  // Fire webhooks
  fireWebhook(sr.workspaceId, "document.signed", {
    requestId: sr.id,
    signerEmail: sr.signerEmail,
    signerName: sr.signerName,
    signedAt: signedAt.toISOString(),
  }).catch(() => {});

  return NextResponse.json({
    status: "success",
    data: { signedPdfUrl },
  });
}
