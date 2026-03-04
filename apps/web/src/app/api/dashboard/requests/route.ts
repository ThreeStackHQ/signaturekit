import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { signRequests } from "@signaturekit/db";
import { eq, desc } from "drizzle-orm";

export const GET = auth(async (req) => {
  if (!req.auth?.user) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized" },
      { status: 401 },
    );
  }

  const requests = await db()
    .select({
      id: signRequests.id,
      documentTitle: signRequests.documentTitle,
      signerEmail: signRequests.signerEmail,
      signerName: signRequests.signerName,
      status: signRequests.status,
      createdAt: signRequests.createdAt,
      expiresAt: signRequests.expiresAt,
      signedAt: signRequests.signedAt,
    })
    .from(signRequests)
    .where(eq(signRequests.workspaceId, req.auth.user.workspaceId))
    .orderBy(desc(signRequests.createdAt));

  return NextResponse.json({ status: "success", data: requests });
});
