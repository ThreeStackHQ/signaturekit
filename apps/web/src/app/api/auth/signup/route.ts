export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { z } from "zod";
import { hash } from "bcryptjs";
import { nanoid } from "nanoid";
import { users, workspaces, workspaceMembers } from "@signaturekit/db";
import { db } from "@/lib/db";

const signupSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
  name: z.string().min(1).max(255),
  workspaceName: z.string().min(1).max(255),
});

export async function POST(request: Request) {
  const body: unknown = await request.json();
  const parsed = signupSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { status: "fail", message: "Validation failed", errors: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const { email, password, name, workspaceName } = parsed.data;
  const passwordHash = await hash(password, 12);
  const slug = nanoid(8).toLowerCase();

  try {
    const [user] = await db()
      .insert(users)
      .values({ email, passwordHash, name })
      .returning();

    const [workspace] = await db()
      .insert(workspaces)
      .values({ name: workspaceName, slug })
      .returning();

    await db().insert(workspaceMembers).values({
      workspaceId: workspace.id,
      userId: user.id,
      role: "owner",
    });

    return NextResponse.json({ status: "success", data: { success: true } }, { status: 201 });
  } catch (error: unknown) {
    const message =
      error instanceof Error && error.message.includes("unique")
        ? "Email already in use"
        : "Failed to create account";
    const status = message === "Email already in use" ? 409 : 500;
    return NextResponse.json({ status: "fail", message }, { status });
  }
}
