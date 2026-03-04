import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { signRequests, type SignField } from "@signaturekit/db";
import { getFromR2, uploadToR2, getPresignedUrl } from "@/lib/r2";
import { fireWebhooks } from "@/lib/webhooks";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

const submitSchema = z.object({
  signatureDataUrl: z.string().min(1),
  method: z.enum(["draw", "type", "upload"]),
});

export async function POST(
  request: NextRequest,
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

  if (new Date() > sr.expiresAt) {
    await db()
      .update(signRequests)
      .set({ status: "expired" })
      .where(eq(signRequests.id, sr.id));
    return NextResponse.json(
      { status: "fail", message: "Sign request has expired" },
      { status: 410 },
    );
  }

  const body: unknown = await request.json();
  const parsed = submitSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { status: "fail", message: "Validation failed", errors: parsed.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const { signatureDataUrl, method } = parsed.data;

  // Decode base64 PNG signature
  const base64Match = signatureDataUrl.match(
    /^data:image\/png;base64,(.+)$/,
  );
  if (!base64Match) {
    return NextResponse.json(
      { status: "fail", message: "Invalid signature data URL. Must be a base64 PNG." },
      { status: 400 },
    );
  }
  const signatureBytes = Buffer.from(base64Match[1], "base64");

  // Load original PDF from R2
  const originalPdf = await getFromR2(sr.r2KeyOriginal!);
  const pdfDoc = await PDFDocument.load(originalPdf);
  const signatureImage = await pdfDoc.embedPng(signatureBytes);

  // Stamp signature at each field position
  const fields = sr.fields as SignField[];
  for (const field of fields) {
    const pageIndex = field.page - 1;
    const page = pdfDoc.getPage(pageIndex);
    const { height: pageHeight } = page.getSize();

    // Convert top-left coords to pdf-lib bottom-left
    const pdfY = pageHeight - field.y - field.h;

    page.drawImage(signatureImage, {
      x: field.x,
      y: pdfY,
      width: field.w,
      height: field.h,
    });
  }

  // Add audit trail page
  const auditPage = pdfDoc.addPage();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const { height: auditHeight } = auditPage.getSize();
  const ipAddress =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";
  const timestamp = new Date().toISOString();

  let y = auditHeight - 60;
  const lineHeight = 20;

  auditPage.drawText("Audit Trail", {
    x: 50,
    y,
    size: 18,
    font: fontBold,
    color: rgb(0.051, 0.58, 0.533),
  });
  y -= lineHeight * 2;

  const auditLines = [
    `Document: ${sr.documentTitle}`,
    `Document ID: ${sr.id}`,
    `Signer: ${sr.signerName} (${sr.signerEmail})`,
    `IP Address: ${ipAddress}`,
    `Signed At: ${timestamp}`,
    `Method: ${method}`,
    `Token: ${sr.token}`,
  ];

  for (const line of auditLines) {
    auditPage.drawText(line, { x: 50, y, size: 11, font });
    y -= lineHeight;
  }

  // Save signed PDF
  const signedPdfBytes = await pdfDoc.save();
  const r2KeySigned = `sign-requests/${sr.id}/signed.pdf`;
  await uploadToR2(r2KeySigned, signedPdfBytes, "application/pdf");

  // Update sign request
  await db()
    .update(signRequests)
    .set({
      status: "signed",
      r2KeySigned,
      signedAt: new Date(),
      ipAddress,
      signatureMethod: method,
    })
    .where(eq(signRequests.id, sr.id));

  // Fire webhook async
  setImmediate(() => {
    fireWebhooks(
      sr.workspaceId,
      "document.signed",
      {
        requestId: sr.id,
        documentTitle: sr.documentTitle,
        signerEmail: sr.signerEmail,
        signerName: sr.signerName,
        signedAt: timestamp,
      },
      sr.id,
    ).catch(console.error);
  });

  const downloadUrl = await getPresignedUrl(r2KeySigned, 900);

  return NextResponse.json({
    status: "success",
    data: { downloadUrl },
  });
}
