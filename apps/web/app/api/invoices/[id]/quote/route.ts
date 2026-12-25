import { assertCan } from "@sottolink/domain";
import { createQuoteForInvoice, getDb, getInvoiceById } from "@sottolink/db";
import { assertApiScope, authenticateRequest, errorResponse, handleError, json } from "@/lib/api";
import { quoteView } from "@/lib/view";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await authenticateRequest(req, { mutation: true });
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    assertApiScope(ctx, "invoice:create");
    assertCan(ctx.actor, "invoice:create");
    const { id } = await params;
    const db = await getDb();
    const invoice = await getInvoiceById(db, ctx.actor, id);
    let consentToRefresh = false;
    try {
      const body = (await req.json()) as { consentToRefresh?: boolean };
      consentToRefresh = Boolean(body?.consentToRefresh);
    } catch {
      consentToRefresh = false;
    }
    const result = await createQuoteForInvoice(db, { invoiceId: id, consentToRefresh });
    return json({
      quote: quoteView(result.quote, invoice.localCurrency),
      reused: result.reused,
      attemptId: result.attemptId,
    });
  } catch (err) {
    return handleError(err);
  }
}
