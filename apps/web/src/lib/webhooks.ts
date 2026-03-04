import crypto from "node:crypto";
import { db } from "./db";
import { webhooks, webhookDeliveries } from "@signaturekit/db";
import { eq, and } from "drizzle-orm";
import { sql } from "drizzle-orm";

export async function fireWebhooks(
  workspaceId: string,
  event: string,
  payload: Record<string, unknown>,
  signRequestId?: string,
): Promise<void> {
  const activeWebhooks = await db()
    .select()
    .from(webhooks)
    .where(
      and(eq(webhooks.workspaceId, workspaceId), eq(webhooks.isActive, true)),
    );

  const matching = activeWebhooks.filter((wh) => wh.events.includes(event));

  for (const wh of matching) {
    deliverWebhook(wh.id, wh.url, wh.secret, event, payload, signRequestId);
  }
}

async function deliverWebhook(
  webhookId: string,
  url: string,
  secret: string,
  event: string,
  payload: Record<string, unknown>,
  signRequestId?: string,
  attempt = 1,
): Promise<void> {
  const body = JSON.stringify({ event, data: payload });
  const signature = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("hex");

  let responseStatus: number | null = null;
  let success = false;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-SignatureKit-Signature": signature,
      },
      body,
      signal: AbortSignal.timeout(10_000),
    });
    responseStatus = res.status;
    success = res.ok;
  } catch {
    success = false;
  }

  const backoffMs = [0, 1000, 8000, 64000];
  const maxAttempts = 3;
  const nextRetryAt =
    !success && attempt < maxAttempts
      ? new Date(Date.now() + (backoffMs[attempt] ?? 64000))
      : null;

  await db().insert(webhookDeliveries).values({
    webhookId,
    signRequestId: signRequestId ?? null,
    event,
    payload,
    responseStatus,
    success,
    attempts: attempt,
    nextRetryAt,
  });

  if (!success && attempt < maxAttempts) {
    const delay = backoffMs[attempt] ?? 64000;
    setTimeout(() => {
      deliverWebhook(
        webhookId,
        url,
        secret,
        event,
        payload,
        signRequestId,
        attempt + 1,
      );
    }, delay);
  }
}
