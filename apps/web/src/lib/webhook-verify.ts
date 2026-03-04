import { createHmac, timingSafeEqual } from "crypto";

/**
 * Verify an incoming SignatureKit webhook signature using constant-time comparison.
 * This prevents timing attacks when validating HMAC signatures.
 *
 * @param body - The raw request body string
 * @param signatureHeader - The X-SignatureKit-Signature header value (e.g., "sha256=abc123...")
 * @param secret - The webhook secret
 * @returns true if valid, false otherwise
 */
export function verifyWebhookSignature(
  body: string,
  signatureHeader: string,
  secret: string
): boolean {
  const prefix = "sha256=";
  if (!signatureHeader.startsWith(prefix)) {
    return false;
  }

  const receivedSig = signatureHeader.slice(prefix.length);
  const expectedSig = createHmac("sha256", secret)
    .update(body)
    .digest("hex");

  // Constant-time comparison to prevent timing attacks
  const a = Buffer.from(receivedSig, "hex");
  const b = Buffer.from(expectedSig, "hex");

  if (a.length !== b.length) {
    return false;
  }

  return timingSafeEqual(a, b);
}
