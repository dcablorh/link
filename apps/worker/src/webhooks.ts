import { signWebhookBody, webhookDeliveriesPending, type Db } from "@sottolink/db";

export interface DeliverySummary {
  attempted: number;
  delivered: number;
  failed: number;
  retried: number;
}

/** Delivers pending webhook payloads with HMAC signatures and bounded retries. */
export async function deliverPendingWebhooks(db: Db, limit = 20): Promise<DeliverySummary> {
  const rows = (await webhookDeliveriesPending(db, limit)) as Array<Record<string, any>>;
  const summary: DeliverySummary = { attempted: 0, delivered: 0, failed: 0, retried: 0 };
  for (const row of rows) {
    summary.attempted += 1;
    const timestamp = Math.floor(Date.now() / 1000);
    const envelope = JSON.stringify({
      id: row.event_id,
      type: row.event_type,
      createdAt: new Date(row.created_at).toISOString(),
      data: typeof row.payload === "string" ? JSON.parse(row.payload) : row.payload,
    });
    const signature = signWebhookBody(row.secret, timestamp, envelope);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const response = await fetch(row.url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-sottolink-signature": signature,
          "x-sottolink-event": row.event_type,
        },
        body: envelope,
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (response.ok) {
        await db.query(
          "update webhook_deliveries set status='delivered', attempts=attempts+1, delivered_at=now(), last_error=null where id=$1",
          [row.id],
        );
        summary.delivered += 1;
      } else {
        await registerFailure(db, row, `HTTP ${response.status}`);
        summary.retried += 1;
      }
    } catch (err) {
      await registerFailure(db, row, err instanceof Error ? err.message : "delivery error");
      summary.retried += 1;
    }
  }
  return summary;
}

async function registerFailure(db: Db, row: Record<string, any>, message: string): Promise<void> {
  const attempts = Number(row.attempts) + 1;
  const status = attempts >= 5 ? "failed" : "pending";
  await db.query(
    "update webhook_deliveries set attempts=$1, status=$2, last_error=$3 where id=$4",
    [attempts, status, message.slice(0, 300), row.id],
  );
}

export async function drainOutbox(db: Db, limit = 50): Promise<number> {
  const res = await db.query("select id from outbox where status='pending' order by created_at asc limit $1", [limit]);
  for (const row of res.rows as { id: string }[]) {
    await db.query("update outbox set status='processed', processed_at=now(), attempts=attempts+1 where id=$1", [row.id]);
  }
  return res.rows.length;
}
