import { assertCan } from "@sottolink/domain";
import { getDailyReport, getDb } from "@sottolink/db";
import { assertApiScope, authenticateRequest, errorResponse, handleError, json } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const ctx = await authenticateRequest(req);
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    assertApiScope(ctx, "report:read");
    assertCan(ctx.actor, "report:read");
    const url = new URL(req.url);
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const now = Date.now();
    const fromMs = from ? Date.parse(from) : now - 7 * 86_400_000;
    const toMs = to ? Date.parse(to) : now + 60_000;
    if (!Number.isFinite(fromMs) || !Number.isFinite(toMs)) {
      return errorResponse("VALIDATION_ERROR", "Invalid date range", 400);
    }
    const report = await getDailyReport(await getDb(), ctx.actor, { fromMs, toMs });
    if (url.searchParams.get("format") === "csv") {
      const header = "date,settled_asset_minor,refunds_asset_minor,net_asset_minor,payments_count,invoices_created,invoices_paid,local_invoiced_estimate_minor,asset_key";
      const lines = report.rows.map((r) =>
        [r.date, r.settledAssetMinor, r.refundsAssetMinor, r.netAssetMinor, r.paymentsCount, r.invoicesCreated, r.invoicesPaid, r.localInvoicedEstimateMinor,report.assetKey].join(","),
      );
      const csv = [header, ...lines].join("\n");
      return new Response(csv, {
        headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": `attachment; filename="sottolink-report-${new Date().toISOString().slice(0, 10)}.csv"`,
        },
      });
    }
    return json(report);
  } catch (err) {
    return handleError(err);
  }
}
