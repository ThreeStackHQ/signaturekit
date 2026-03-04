import { URL } from "url";
import dns from "dns/promises";

/**
 * SSRF protection: validates that a URL does not resolve to private/internal IPs.
 * Blocks loopback, link-local, private ranges, and metadata endpoints.
 */

const BLOCKED_RANGES = [
  // Loopback
  /^127\./,
  /^::1$/,
  /^0\./,
  // Private networks (RFC 1918)
  /^10\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  // Link-local
  /^169\.254\./,
  /^fe80:/i,
  // AWS/Cloud metadata
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
  // Broadcast
  /^255\.255\.255\.255$/,
  // IPv6 private
  /^fc00:/i,
  /^fd/i,
];

function isPrivateIp(ip: string): boolean {
  return BLOCKED_RANGES.some((r) => r.test(ip));
}

/**
 * Validate a document URL for SSRF safety.
 * Returns { safe: true } or { safe: false, reason: string }.
 */
export async function validateDocumentUrl(
  rawUrl: string
): Promise<{ safe: true } | { safe: false; reason: string }> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { safe: false, reason: "Invalid URL" };
  }

  // Only allow http(s)
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { safe: false, reason: "Only http(s) URLs are allowed" };
  }

  // Block URLs with auth info
  if (parsed.username || parsed.password) {
    return { safe: false, reason: "URLs with credentials are not allowed" };
  }

  const hostname = parsed.hostname;

  // Block localhost aliases
  if (
    hostname === "localhost" ||
    hostname === "0.0.0.0" ||
    hostname === "[::1]"
  ) {
    return { safe: false, reason: "Localhost URLs are not allowed" };
  }

  // Resolve hostname and check all IPs
  try {
    const addresses = await dns.resolve4(hostname).catch(() => [] as string[]);
    const addresses6 = await dns.resolve6(hostname).catch(() => [] as string[]);
    const allAddresses = [...addresses, ...addresses6];

    if (allAddresses.length === 0) {
      return { safe: false, reason: "Could not resolve hostname" };
    }

    for (const ip of allAddresses) {
      if (isPrivateIp(ip)) {
        return { safe: false, reason: "URL resolves to a private IP address" };
      }
    }
  } catch {
    return { safe: false, reason: "DNS resolution failed" };
  }

  return { safe: true };
}

/** Max PDF file size: 50 MB */
export const MAX_PDF_SIZE = 50 * 1024 * 1024;
