import { assertCan } from "@sottolink/domain";
import { getDb, listPayments } from "@sottolink/db";
import { assertApiScope, authenticateRequest, errorResponse, handleError, json } from "@/lib/api";
import { paymentView } from "@/lib/view";

export async function GET(req: Request) {
  try {
    const ctx = await authenticateRequest(req);
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    assertApiScope(ctx, "payment:read");
    assertCan(ctx.actor, "payment:read");
    const rows = await listPayments(await getDb(), ctx.actor);
    return json({ payments: rows.map((r) => paymentView(r)) });
  } catch (err) {
    return handleError(err);
  }
}
