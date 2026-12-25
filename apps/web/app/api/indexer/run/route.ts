import { assertCan } from "@sottolink/domain";
import { confirmSubmittedRefunds, expireOverdueInvoices, getDb, runIndexerOnce } from "@sottolink/db";
import { authenticateRequest, errorResponse, handleError, json } from "@/lib/api";

export async function POST(req: Request) {
  try {
    const ctx = await authenticateRequest(req, { mutation: true });
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    assertCan(ctx.actor, "payment:read");
    const db = await getDb();
    const snapshot = await runIndexerOnce(db, { limit: 50 });
    const refunds = await confirmSubmittedRefunds(db);
    const expired = await expireOverdueInvoices(db);
    return json({ snapshot, refunds, expired });
  } catch (err) {
    return handleError(err);
  }
}
