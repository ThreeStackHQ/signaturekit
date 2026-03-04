import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { apiKeys } from "@signaturekit/db";
import { eq, isNull } from "drizzle-orm";
import { z } from "zod";
import crypto from "node:crypto";

const createKeySchema = z.object({
  name: z.string().min(1).max(100),
});

export const GET = auth(async (req) => {
  if (!req.auth?.user) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized" },
      { status: 401 },
    );
  }

  const keys = await db()
    .select({
      id: apiKeys.id,
      name: apiKeys.name,
      keyPrefix: apiKeys.keyPrefix,
      createdAt: apiKeys.createdAt,
      revokedAt: apiKeys.revokedAt,
    })
    .from(apiKeys)
    .where(eq(apiKeys.workspaceId, req.auth.user.workspaceId));

  return NextResponse.json({ status: "success", data: keys });
});

export const POST = auth(async (req) => {
  if (!req.auth?.user) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized" },
      { status: 401 },
    );
  }

  const body: unknown = await req.json();
  const parsed = createKeySchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { status: "fail", message: "Validation failed", errors: parsed.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const rawKey = `sk_${crypto.randomBytes(32).toString("hex")}`;
  const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");
  const keyPrefix = rawKey.slice(0, 11); // "sk_" + 8 hex chars

  const [key] = await db()
    .insert(apiKeys)
    .values({
      workspaceId: req.auth.user.workspaceId,
      name: parsed.data.name,
      keyHash,
      keyPrefix,
    })
    .returning({ id: apiKeys.id, name: apiKeys.name, keyPrefix: apiKeys.keyPrefix, createdAt: apiKeys.createdAt });

  return NextResponse.json(
    { status: "success", data: { ...key, key: rawKey } },
    { status: 201 },
  );
});
