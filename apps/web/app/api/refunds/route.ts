import { assertCan, createRefundSchema } from "@sottolink/domain";
import { getDb, listRefunds, requestRefund } from "@sottolink/db";
import { authenticateRequest, errorResponse, handleError, json, readJson } from "@/lib/api";
import { refundView } from "@/lib/view";

export async function GET(req: Request) {
  try {
    const ctx = await authenticateRequest(req);
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    const refunds = await listRefunds(await getDb(), ctx.actor);
    return json({ refunds: refunds.map(refundView) });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await authenticateRequest(req, { mutation: true });
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    assertCan(ctx.actor, "refund:create");
    const parsed = createRefundSchema.safeParse(await readJson(req));
    if (!parsed.success) {
      return errorResponse("VALIDATION_ERROR", "Check the refund fields", 400, parsed.error.flatten());
    }
    const refund = await requestRefund(await getDb(), ctx.actor, {
      invoiceId: parsed.data.invoiceId,
      ledgerEventId: parsed.data.paymentId,
      amountMinor: BigInt(parsed.data.amountMinor),
      destination: parsed.data.destination,
      assetCode: parsed.data.assetCode,
      assetIssuer: parsed.data.assetIssuer ?? null,
      reason: parsed.data.reason,
    });
    return json({ refund: refundView(refund) }, 201);
  } catch (err) {
    return handleError(err);
  }
}
