import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { apiKeys } from "@signaturekit/db";
import { db } from "./db";

export async function validateApiKey(
  authHeader: string | null,
): Promise<{ workspaceId: string } | null> {
  if (!authHeader) return null;

  const keyHash = crypto.createHash("sha256").update(authHeader).digest("hex");

  const [key] = await db()
    .select()
    .from(apiKeys)
    .where(eq(apiKeys.keyHash, keyHash))
    .limit(1);

  if (!key || key.revokedAt) return null;

  return { workspaceId: key.workspaceId };
}
