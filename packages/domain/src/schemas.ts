import { z } from "zod";

export const minorStringSchema = z.string().regex(/^(0|[1-9][0-9]*)$/, "must be an integer minor-unit string");

export const createInvoiceLineSchema = z.object({
  description: z.string().trim().min(1).max(200),
  quantity: z.number().int().min(1).max(1_000_000),
  unitPriceMinor: minorStringSchema,
  discountMinor: minorStringSchema.optional().default("0"),
});

export const createInvoiceSchema = z.object({
  storeId: z.string().min(1).max(64),
  customerName: z.string().trim().max(120).optional(),
  customerContact: z.string().trim().max(254).optional(),
  localCurrency: z.string().trim().length(3).toUpperCase(),
  lines: z.array(createInvoiceLineSchema).min(1).max(100),
  discountMinor: minorStringSchema.optional().default("0"),
  taxRateBps: z.number().int().min(0).max(10_000).optional().default(0),
  dueAt: z.string().datetime().optional(),
  notes: z.string().trim().max(500).optional(),
});

export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>;

export const createQuoteSchema = z.object({
  invoiceId: z.string().min(1).max(64),
  localAmountMinor: minorStringSchema.optional(),
  consentToRefresh: z.boolean().optional().default(false),
});

export const createRefundSchema = z.object({
  invoiceId: z.string().min(1).max(64),
  paymentId: z.string().min(1).max(64),
  amountMinor: minorStringSchema,
  destination: z.string().min(3).max(128),
  assetCode: z.string().min(1).max(12),
  assetIssuer: z.string().max(64).optional(),
  reason: z.string().trim().min(3).max(300),
});

export const createStoreSchema = z.object({
  name: z.string().trim().min(2).max(120),
  displayCurrency: z.string().trim().length(3).toUpperCase().default("GHS"),
  settlementAddress: z.string().trim().min(3).max(128),
  settlementAssetCode: z.string().trim().min(1).max(12).default("USDC"),
  settlementAssetIssuer: z.string().trim().max(64).optional(),
  receiptFooter: z.string().trim().max(200).optional(),
});

export const createProductSchema = z.object({
  storeId: z.string().min(1).max(64),
  name: z.string().trim().min(1).max(120),
  priceMinor: minorStringSchema,
  sku: z.string().trim().max(64).optional(),
  active: z.boolean().optional().default(true),
});

export const startShiftSchema = z.object({
  storeId: z.string().min(1).max(64),
  openingFloatMinor: minorStringSchema.optional().default("0"),
});

export const createWebhookSchema = z.object({
  storeId: z.string().min(1).max(64),
  url: z.string().url().max(500),
  description: z.string().trim().max(120).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
});
