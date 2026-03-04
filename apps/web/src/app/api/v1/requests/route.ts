import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import crypto from "node:crypto";
import { eq, and, gte, sql } from "drizzle-orm";
import { validateApiKey } from "@/lib/api-key";
import { db } from "@/lib/db";
import { signRequests, workspaces } from "@signaturekit/db";
import { uploadToR2 } from "@/lib/r2";
import { sendSigningInvitation } from "@/lib/email";
import { checkRateLimit } from "@/lib/rate-limit";

const fieldSchema = z.object({
  type: z.literal("signature"),
  page: z.number().int().min(1),
  x: z.number().min(0),
  y: z.number().min(0),
  w: z.number().min(10),
  h: z.number().min(10),
});

const createRequestSchema = z.object({
  documentUrl: z.string().url(),
  signerEmail: z.string().email(),
  signerName: z.string().min(1).max(200),
  fields: z.array(fieldSchema).min(1),
  expiresIn: z.number().int().min(1).max(90).default(7),
});

export async function POST(request: NextRequest) {
  const apiKey = request.headers.get("X-API-Key");
  const workspace = await validateApiKey(apiKey);

  if (!workspace) {
    return NextResponse.json(
      { status: "fail", message: "Invalid or missing API key" },
      { status: 401 },
    );
  }

  const { allowed, remaining } = checkRateLimit(workspace.workspaceId);
  if (!allowed) {
    return NextResponse.json(
      { status: "fail", message: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  const body: unknown = await request.json();
  const parsed = createRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { status: "fail", message: "Validation failed", errors: parsed.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const { documentUrl, signerEmail, signerName, fields, expiresIn } =
    parsed.data;

  // Check plan limits
  const [ws] = await db()
    .select()
    .from(workspaces)
    .where(eq(workspaces.id, workspace.workspaceId))
    .limit(1);

  if (!ws) {
    return NextResponse.json(
      { status: "fail", message: "Workspace not found" },
      { status: 404 },
    );
  }

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [{ count: requestsThisMonth }] = await db()
    .select({ count: sql<number>`count(*)::int` })
    .from(signRequests)
    .where(
      and(
        eq(signRequests.workspaceId, workspace.workspaceId),
        gte(signRequests.createdAt, startOfMonth),
      ),
    );

  if (requestsThisMonth >= ws.requestLimit) {
    return NextResponse.json(
      { status: "fail", message: "Monthly request limit reached. Upgrade your plan." },
      { status: 403 },
    );
  }

  // Fetch document
  let pdfBuffer: Buffer;
  try {
    const res = await fetch(documentUrl, { signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`Failed to fetch: ${res.status}`);
    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("pdf")) throw new Error("Not a PDF");
    pdfBuffer = Buffer.from(await res.arrayBuffer());
  } catch {
    return NextResponse.json(
      { status: "fail", message: "Could not fetch document. Ensure URL points to a valid PDF." },
      { status: 400 },
    );
  }

  const requestId = crypto.randomUUID();
  const token = crypto.randomUUID();
  const r2Key = `sign-requests/${requestId}/original.pdf`;

  await uploadToR2(r2Key, pdfBuffer, "application/pdf");

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + expiresIn);

  const documentTitle =
    new URL(documentUrl).pathname.split("/").pop()?.replace(/\.pdf$/i, "") ??
    "Document";

  const [signRequest] = await db()
    .insert(signRequests)
    .values({
      id: requestId,
      workspaceId: workspace.workspaceId,
      documentTitle,
      signerEmail,
      signerName,
      token,
      status: "pending",
      fields,
      r2KeyOriginal: r2Key,
      expiresAt,
    })
    .returning();

  const signingUrl = `https://signaturekit.threestack.io/sign/${token}`;

  // Send invitation email (fire-and-forget)
  sendSigningInvitation({
    to: signerEmail,
    signerName,
    documentTitle,
    signingUrl,
  }).catch(console.error);

  return NextResponse.json(
    {
      status: "success",
      data: {
        requestId: signRequest.id,
        signingUrl,
        status: "pending",
      },
    },
    { status: 201 },
  );
}
