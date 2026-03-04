import { Resend } from "resend";
import { env } from "./env";

let _resend: Resend | undefined;

function resend(): Resend {
  if (_resend) return _resend;
  _resend = new Resend(env().RESEND_API_KEY);
  return _resend;
}

export async function sendSigningInvitation(opts: {
  to: string;
  signerName: string;
  documentTitle: string;
  signingUrl: string;
}): Promise<void> {
  await resend().emails.send({
    from: "SignatureKit <noreply@signaturekit.threestack.io>",
    to: opts.to,
    subject: `Please sign: ${opts.documentTitle}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0d9488;">SignatureKit</h2>
        <p>Hi ${escapeHtml(opts.signerName)},</p>
        <p>You've been asked to sign <strong>${escapeHtml(opts.documentTitle)}</strong>.</p>
        <p>
          <a href="${escapeHtml(opts.signingUrl)}"
             style="display: inline-block; padding: 12px 24px; background-color: #0d9488; color: white; text-decoration: none; border-radius: 6px;">
            Review &amp; Sign Document
          </a>
        </p>
        <p style="color: #666; font-size: 14px;">
          This link will expire in 7 days. If you didn't expect this email, you can safely ignore it.
        </p>
      </div>
    `,
  });
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
