import { assertCan, createInvoiceSchema, DomainError } from "@sottolink/domain";
import { getDb, getInvoiceById, updateInvoiceDraft } from "@sottolink/db";
import {
  assertApiScope,
  authenticateRequest,
  errorResponse,
  handleError,
  json,
  readJson,
} from "@/lib/api";
import { invoiceView } from "@/lib/view";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await authenticateRequest(req);
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    assertApiScope(ctx, "invoice:read");
    const { id } = await params;
    const invoice = await getInvoiceById(await getDb(), ctx.actor, id);
    return json({ invoice: invoiceView(invoice) });
  } catch (err) {
    return handleError(err);
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await authenticateRequest(req, { mutation: true });
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    assertApiScope(ctx, "invoice:create");
    assertCan(ctx.actor, "invoice:create");
    const { id } = await params;
    const parsed = createInvoiceSchema.safeParse(await readJson(req));
    if (!parsed.success) {
      return errorResponse("VALIDATION_ERROR", "Check the invoice fields", 400, parsed.error.flatten());
    }
    const invoice = await updateInvoiceDraft(await getDb(), ctx.actor, id, parsed.data);
    return json({ invoice: invoiceView(invoice) });
  } catch (err) {
    if (err instanceof DomainError && err.code === "FORBIDDEN") {
      return errorResponse("FORBIDDEN", err.message, 403);
    }
    return handleError(err);
  }
}
