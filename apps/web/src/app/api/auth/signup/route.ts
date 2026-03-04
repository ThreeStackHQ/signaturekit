import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { nanoid } from "nanoid";
import { z } from "zod";
import { db } from "@/lib/db";
import { users, workspaces, workspaceMembers } from "@signaturekit/db";

const signupSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
  name: z.string().min(2).max(100),
  workspaceName: z.string().min(2).max(100),
});

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${base}-${nanoid(6)}`;
}

export async function POST(request: Request) {
  const body: unknown = await request.json();
  const parsed = signupSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        status: "fail",
        message: "Validation failed",
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 422 },
    );
  }

  const { email, password, name, workspaceName } = parsed.data;

  const passwordHash = await hash(password, 12);
  const slug = slugify(workspaceName);

  try {
    const [workspace] = await db()
      .insert(workspaces)
      .values({
        name: workspaceName,
        slug,
        plan: "free",
        requestLimit: 3,
      })
      .returning();

    const [user] = await db()
      .insert(users)
      .values({
        email: email.toLowerCase(),
        name,
        passwordHash,
        workspaceId: workspace.id,
        role: "owner",
      })
      .returning({ id: users.id, email: users.email, name: users.name });

    await db().insert(workspaceMembers).values({
      workspaceId: workspace.id,
      userId: user.id,
      role: "owner",
    });

    return NextResponse.json(
      {
        status: "success",
        data: { user: { id: user.id, email: user.email, name: user.name } },
      },
      { status: 201 },
    );
  } catch (error: unknown) {
    if (
      error instanceof Error &&
      error.message.includes("users_email_idx")
    ) {
      return NextResponse.json(
        { status: "fail", message: "Email already in use" },
        { status: 409 },
      );
    }
    throw error;
  }
}
