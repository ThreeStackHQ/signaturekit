import { Resend } from "resend";
import { env } from "./env";
import { escapeHtml } from "./html-escape";

let _resend: Resend | null = null;

function resend(): Resend {
  if (_resend) return _resend;
  _resend = new Resend(env().RESEND_API_KEY);
  return _resend;
}

export async function sendSigningInvitation(
  signerEmail: string,
  signerName: string,
  signingUrl: string
): Promise<void> {
  await resend().emails.send({
    from: "SignatureKit <noreply@signaturekit.dev>",
    to: signerEmail,
    subject: "You have a document to sign",
    html: `
      <h2>Hello ${escapeHtml(signerName)},</h2>
      <p>You have been requested to sign a document.</p>
      <p><a href="${escapeHtml(signingUrl)}" style="display:inline-block;padding:12px 24px;background:#0d9488;color:#fff;border-radius:6px;text-decoration:none;">Review &amp; Sign Document</a></p>
      <p>This link will expire. Please sign promptly.</p>
      <p>— SignatureKit</p>
    `,
  });
}

export async function sendSignedNotification(
  requesterEmail: string,
  signerName: string,
  signedPdfUrl: string,
  requestId: string
): Promise<void> {
  await resend().emails.send({
    from: "SignatureKit <noreply@signaturekit.dev>",
    to: requesterEmail,
    subject: `${escapeHtml(signerName)} has signed your document`,
    html: `
      <h2>Document Signed</h2>
      <p><strong>${escapeHtml(signerName)}</strong> has signed the document (Request ID: ${escapeHtml(requestId)}).</p>
      <p><a href="${escapeHtml(signedPdfUrl)}" style="display:inline-block;padding:12px 24px;background:#0d9488;color:#fff;border-radius:6px;text-decoration:none;">Download Signed PDF</a></p>
      <p>This link expires in 7 days.</p>
      <p>— SignatureKit</p>
    `,
  });
}

export async function sendSignerReceipt(
  signerEmail: string,
  signerName: string,
  requestId: string
): Promise<void> {
  await resend().emails.send({
    from: "SignatureKit <noreply@signaturekit.dev>",
    to: signerEmail,
    subject: "You signed a document",
    html: `
      <h2>Signing Confirmation</h2>
      <p>Hello ${escapeHtml(signerName)}, you have successfully signed a document (ID: ${escapeHtml(requestId)}).</p>
      <p>A copy has been sent to the requester.</p>
      <p>— SignatureKit</p>
    `,
  });
}

export async function sendDeclinedNotification(
  requesterEmail: string,
  signerName: string,
  requestId: string,
  reason?: string
): Promise<void> {
  await resend().emails.send({
    from: "SignatureKit <noreply@signaturekit.dev>",
    to: requesterEmail,
    subject: `${escapeHtml(signerName)} declined to sign`,
    html: `
      <h2>Document Declined</h2>
      <p><strong>${escapeHtml(signerName)}</strong> has declined to sign the document (Request ID: ${escapeHtml(requestId)}).</p>
      ${reason ? `<p><strong>Reason:</strong> ${escapeHtml(reason)}</p>` : ""}
      <p>— SignatureKit</p>
    `,
  });
}
