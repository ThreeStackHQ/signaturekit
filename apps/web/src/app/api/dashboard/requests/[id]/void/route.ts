import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { signRequests } from "@signaturekit/db";
import { eq, and } from "drizzle-orm";
import { fireWebhooks } from "@/lib/webhooks";

export const PATCH = auth(
  async (req, { params }: { params: Promise<{ id: string }> }) => {
    if (!req.auth?.user) {
      return NextResponse.json(
        { status: "fail", message: "Unauthorized" },
        { status: 401 },
      );
    }

    const { id } = await params;

    const [sr] = await db()
      .select()
      .from(signRequests)
      .where(
        and(
          eq(signRequests.id, id),
          eq(signRequests.workspaceId, req.auth.user.workspaceId),
        ),
      )
      .limit(1);

    if (!sr) {
      return NextResponse.json(
        { status: "fail", message: "Request not found" },
        { status: 404 },
      );
    }

    if (sr.status !== "pending") {
      return NextResponse.json(
        { status: "fail", message: "Only pending requests can be voided" },
        { status: 400 },
      );
    }

    await db()
      .update(signRequests)
      .set({ status: "voided", voidedAt: new Date() })
      .where(eq(signRequests.id, id));

    fireWebhooks(
      req.auth.user.workspaceId,
      "document.voided",
      { requestId: id, documentTitle: sr.documentTitle },
      id,
    ).catch(console.error);

    return NextResponse.json({ status: "success" });
  },
);
