export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import { signRequests, workspaces } from "@signaturekit/db";
import { authenticateApiKey } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { uploadBuffer } from "@/lib/r2";
import { sendSigningInvitation } from "@/lib/email";
import { env } from "@/lib/env";

const createSchema = z.object({
  documentUrl: z.string().url(),
  signerEmail: z.string().email(),
  signerName: z.string().min(1).max(255),
  fields: z.array(
    z.object({
      type: z.enum(["signature", "date", "initials", "text"]),
      page: z.number().int().min(1),
      x: z.number(),
      y: z.number(),
      w: z.number(),
      h: z.number(),
    })
  ),
  expiresInDays: z.number().int().min(1).max(30).default(7),
});

export async function POST(request: Request) {
  const apiKey = await authenticateApiKey(request);
  if (!apiKey) {
    return NextResponse.json(
      { status: "fail", message: "Invalid or missing API key" },
      { status: 401 }
    );
  }

  if (apiKey.requestCount >= apiKey.requestLimit) {
    return NextResponse.json(
      {
        status: "fail",
        message: `Request limit reached (${apiKey.requestLimit}). Upgrade your plan for more.`,
      },
      { status: 429 }
    );
  }

  const body: unknown = await request.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "fail", message: "Validation failed", errors: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const { documentUrl, signerEmail, signerName, fields, expiresInDays } =
    parsed.data;

  // Fetch the document
  const docRes = await fetch(documentUrl);
  if (!docRes.ok) {
    return NextResponse.json(
      { status: "fail", message: "Failed to fetch document from URL" },
      { status: 400 }
    );
  }
  const pdfBuffer = Buffer.from(await docRes.arrayBuffer());

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + expiresInDays);

  const [signRequest] = await db()
    .insert(signRequests)
    .values({
      workspaceId: apiKey.workspaceId,
      apiKeyId: apiKey.apiKeyId,
      documentUrl,
      signerEmail,
      signerName,
      fields,
      expiresAt,
    })
    .returning();

  // Upload to R2
  const r2Key = `sign-requests/${apiKey.workspaceId}/${signRequest.id}/original.pdf`;
  await uploadBuffer(r2Key, pdfBuffer, "application/pdf");

  await db()
    .update(signRequests)
    .set({ documentR2Key: r2Key })
    .where(eq(signRequests.id, signRequest.id));

  // Increment workspace request count
  await db()
    .update(workspaces)
    .set({ requestCount: sql`${workspaces.requestCount} + 1` })
    .where(eq(workspaces.id, apiKey.workspaceId));

  // Send signing invitation
  const signingUrl = `${env().NEXTAUTH_URL}/sign/${signRequest.token}`;
  await sendSigningInvitation(signerEmail, signerName, signingUrl).catch(
    () => {}
  );

  return NextResponse.json(
    {
      status: "success",
      data: {
        requestId: signRequest.id,
        signingUrl: `/sign/${signRequest.token}`,
        status: "pending",
        expiresAt: signRequest.expiresAt.toISOString(),
      },
    },
    { status: 201 }
  );
}

export async function GET(request: Request) {
  const apiKey = await authenticateApiKey(request);
  if (!apiKey) {
    return NextResponse.json(
      { status: "fail", message: "Invalid or missing API key" },
      { status: 401 }
    );
  }

  const rows = await db()
    .select()
    .from(signRequests)
    .where(eq(signRequests.workspaceId, apiKey.workspaceId))
    .orderBy(signRequests.createdAt);

  return NextResponse.json({ status: "success", data: rows });
}
