import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { apiKeys } from "@signaturekit/db";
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

    const [key] = await db()
      .update(apiKeys)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(apiKeys.id, id),
          eq(apiKeys.workspaceId, req.auth.user.workspaceId),
        ),
      )
      .returning({ id: apiKeys.id });

    if (!key) {
      return NextResponse.json(
        { status: "fail", message: "API key not found" },
        { status: 404 },
      );
    }

    return new NextResponse(null, { status: 204 });
  },
);
