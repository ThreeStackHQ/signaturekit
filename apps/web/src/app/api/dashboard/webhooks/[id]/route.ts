import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { webhooks } from "@signaturekit/db";
import { eq, and } from "drizzle-orm";

export const DELETE = auth(
  async (req, { params }: { params: Promise<{ id: string }> }) => {
    if (!req.auth?.user) {
      return NextResponse.json(
        { status: "fail", message: "Unauthorized" },
        { status: 401 },
      );
    }

    const { id } = await params;

    const [deleted] = await db()
      .delete(webhooks)
      .where(
        and(
          eq(webhooks.id, id),
          eq(webhooks.workspaceId, req.auth.user.workspaceId),
        ),
      )
      .returning({ id: webhooks.id });

    if (!deleted) {
      return NextResponse.json(
        { status: "fail", message: "Webhook not found" },
        { status: 404 },
      );
    }

    return new NextResponse(null, { status: 204 });
  },
);
