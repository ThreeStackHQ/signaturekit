import { createHmac } from "crypto";
import { eq, and } from "drizzle-orm";
import { webhooks, webhookDeliveries } from "@signaturekit/db";
import { db } from "./db";

export async function fireWebhook(
  workspaceId: string,
  event: string,
  payload: Record<string, unknown>
): Promise<void> {
  const activeWebhooks = await db()
    .select()
    .from(webhooks)
    .where(and(eq(webhooks.workspaceId, workspaceId), eq(webhooks.active, true)));

  for (const wh of activeWebhooks) {
    const events = wh.events as string[];
    if (!events.includes(event)) continue;

    const body = JSON.stringify(payload);
    const signature = createHmac("sha256", wh.secret)
      .update(body)
      .digest("hex");

    const [delivery] = await db()
      .insert(webhookDeliveries)
      .values({
        webhookId: wh.id,
        signRequestId:
          typeof payload.requestId === "string" ? payload.requestId : null,
        event,
        payload,
        attempts: 0,
      })
      .returning();

    const delays = [0, 1000, 8000, 64000];

    for (let attempt = 0; attempt < delays.length; attempt++) {
      if (delays[attempt] > 0) {
        await new Promise((r) => setTimeout(r, delays[attempt]));
      }
      try {
        const res = await fetch(wh.url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-SignatureKit-Signature": `sha256=${signature}`,
            "X-SignatureKit-Event": event,
          },
          body,
          signal: AbortSignal.timeout(10000),
        });

        await db()
          .update(webhookDeliveries)
          .set({
            responseStatus: res.status,
            attempts: attempt + 1,
            lastAttemptAt: new Date(),
          })
          .where(eq(webhookDeliveries.id, delivery.id));

        if (res.ok) break;
        if (attempt === delays.length - 1) break;
      } catch {
        await db()
          .update(webhookDeliveries)
          .set({
            attempts: attempt + 1,
            lastAttemptAt: new Date(),
          })
          .where(eq(webhookDeliveries.id, delivery.id));

        if (attempt === delays.length - 1) break;
      }
    }
  }
}
