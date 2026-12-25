import {
  assertCan,
  createInvoiceSchema,
} from "@sottolink/domain";
import { createInvoiceDraft, getDb, listInvoices } from "@sottolink/db";
import {
  assertApiScope,
  authenticateRequest,
  errorResponse,
  getIdempotentResponse,
  handleError,
  idempotencyKey,
  json,
  readJson,
  saveIdempotentResponse,
} from "@/lib/api";
import { invoiceView } from "@/lib/view";

export async function GET(req: Request) {
  try {
    const ctx = await authenticateRequest(req);
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    assertApiScope(ctx, "invoice:read");
    const url = new URL(req.url);
    const status = url.searchParams.get("status") ?? undefined;
    const invoices = await listInvoices(await getDb(), ctx.actor, { status, limit: 100 });
    return json({ invoices: invoices.map((i) => invoiceView(i)) });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await authenticateRequest(req, { mutation: true });
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    assertApiScope(ctx, "invoice:create");
    assertCan(ctx.actor, "invoice:create");
    const key = idempotencyKey(req);
    const cached = await getIdempotentResponse(ctx.actor.merchantId, "invoice.create", key);
    if (cached) return json(cached, 200);

    const parsed = createInvoiceSchema.safeParse(await readJson(req));
    if (!parsed.success) {
      return errorResponse("VALIDATION_ERROR", "Check the invoice fields", 400, parsed.error.flatten());
    }
    const input = parsed.data;
    const actor = ctx.actor.storeId ? ctx.actor : { ...ctx.actor, storeId: input.storeId };
    const invoice = await createInvoiceDraft(await getDb(), actor, input);
    const body = { invoice: invoiceView(invoice) };
    await saveIdempotentResponse(ctx.actor.merchantId, "invoice.create", key, body);
    return json(body, 201);
  } catch (err) {
    return handleError(err);
  }
}
