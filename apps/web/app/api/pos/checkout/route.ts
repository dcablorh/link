import { z } from "zod";
import { calculateInvoiceTotals } from "@sottolink/domain";
import {
  createInvoiceDraft,
  createQuoteForInvoice,
  getDb,
  getStore,
  publishInvoice,
} from "@sottolink/db";
import { assertApiScope, authenticateRequest, errorResponse, handleError, json, readJson } from "@/lib/api";
import { invoiceView, quoteView } from "@/lib/view";

const posCheckoutSchema = z.object({
  items: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(120),
        priceMinor: z.string().regex(/^(0|[1-9][0-9]*)$/),
        quantity: z.number().int().min(1).max(1000),
      }),
    )
    .min(1)
    .max(50),
  customerName: z.string().trim().max(120).optional(),
  discountMinor: z.string().regex(/^(0|[1-9][0-9]*)$/).optional().default("0"),
  taxRateBps: z.number().int().min(0).max(10_000).optional().default(0),
});

export async function POST(req: Request) {
  try {
    const ctx = await authenticateRequest(req, { mutation: true });
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    assertApiScope(ctx, "invoice:create");
    if (ctx.actor.role !== "owner" && ctx.actor.role !== "cashier") {
      return errorResponse("FORBIDDEN", "Only cashiers and owners can take POS payments", 403);
    }
    if (!ctx.actor.storeId) return errorResponse("FORBIDDEN", "No store selected", 403);
    const parsed = posCheckoutSchema.safeParse(await readJson(req));
    if (!parsed.success) {
      return errorResponse("VALIDATION_ERROR", "Check the cart", 400, parsed.error.flatten());
    }
    const data = parsed.data;
    // Validate totals up front so invalid amounts never reach the database.
    calculateInvoiceTotals({
      lines: data.items.map((i) => ({
        description: i.name,
        quantity: i.quantity,
        unitPriceMinor: BigInt(i.priceMinor),
      })),
      discountMinor: BigInt(data.discountMinor),
      taxRateBps: data.taxRateBps,
    });

    const db = await getDb();
    const store = await getStore(db, ctx.actor.storeId, ctx.actor.merchantId);
    if (!store.contractId) {
      return errorResponse("ROUTING_UNAVAILABLE", "Configure a routing contract before taking payment.", 409);
    }
    const draft = await createInvoiceDraft(db, ctx.actor, {
      storeId: ctx.actor.storeId,
      localCurrency: "GHS",
      lines: data.items.map((i) => ({
        description: i.name,
        quantity: i.quantity,
        unitPriceMinor: i.priceMinor,
        discountMinor: "0",
      })),
      discountMinor: data.discountMinor,
      taxRateBps: data.taxRateBps,
      customerName: data.customerName,
    });
    const published = await publishInvoice(db, ctx.actor, draft.id);
    const { quote } = await createQuoteForInvoice(db, { invoiceId: published.id });
    return json(
      {
        invoice: invoiceView(published),
        quote: quoteView(quote),
        payPath: `/pay/${published.publicToken}`,
      },
      201,
    );
  } catch (err) {
    return handleError(err);
  }
}
