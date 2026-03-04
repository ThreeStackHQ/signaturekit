import { eq } from "drizzle-orm";
import { workspaces } from "@signaturekit/db";
import { db } from "./db";

export interface WorkspaceTier {
  plan: "free" | "indie" | "pro";
  requestLimit: number;
  requestCount: number;
}

export async function getWorkspaceTier(
  workspaceId: string
): Promise<WorkspaceTier> {
  const [ws] = await db()
    .select({
      plan: workspaces.plan,
      requestLimit: workspaces.requestLimit,
      requestCount: workspaces.requestCount,
    })
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId))
    .limit(1);

  if (!ws) throw new Error("Workspace not found");

  return {
    plan: ws.plan,
    requestLimit: ws.requestLimit,
    requestCount: ws.requestCount,
  };
}
