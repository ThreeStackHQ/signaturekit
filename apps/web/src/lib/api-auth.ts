import { createHash } from "crypto";
import { eq, and, isNull } from "drizzle-orm";
import { apiKeys, workspaces } from "@signaturekit/db";
import { db } from "./db";

export interface ApiKeyContext {
  apiKeyId: string;
  workspaceId: string;
  plan: "free" | "indie" | "pro";
  requestCount: number;
  requestLimit: number;
}

export async function authenticateApiKey(
  request: Request
): Promise<ApiKeyContext | null> {
  const key = request.headers.get("x-api-key");
  if (!key) return null;

  const keyHash = createHash("sha256").update(key).digest("hex");

  const [row] = await db()
    .select({
      apiKeyId: apiKeys.id,
      workspaceId: apiKeys.workspaceId,
      revokedAt: apiKeys.revokedAt,
      plan: workspaces.plan,
      requestCount: workspaces.requestCount,
      requestLimit: workspaces.requestLimit,
    })
    .from(apiKeys)
    .innerJoin(workspaces, eq(apiKeys.workspaceId, workspaces.id))
    .where(and(eq(apiKeys.keyHash, keyHash), isNull(apiKeys.revokedAt)))
    .limit(1);

  if (!row) return null;

  return {
    apiKeyId: row.apiKeyId,
    workspaceId: row.workspaceId,
    plan: row.plan,
    requestCount: row.requestCount,
    requestLimit: row.requestLimit,
  };
}
