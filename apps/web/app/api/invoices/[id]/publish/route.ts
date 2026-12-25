import { assertCan } from "@sottolink/domain";
import { getDb, publishInvoice } from "@sottolink/db";
import { assertApiScope, authenticateRequest, errorResponse, handleError, json } from "@/lib/api";
import { invoiceView } from "@/lib/view";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await authenticateRequest(req, { mutation: true });
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    assertApiScope(ctx, "invoice:create");
    assertCan(ctx.actor, "invoice:create");
    const { id } = await params;
    const invoice = await publishInvoice(await getDb(), ctx.actor, id);
    return json({ invoice: invoiceView(invoice) });
  } catch (err) {
    return handleError(err);
  }
}
