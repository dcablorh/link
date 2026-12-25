import {
  getDb,
  getInvoiceByPublicToken,
  listQuotes,
  listReceiptsForInvoice,
  listLatestQuote,
} from "@sottolink/db";
import { maybeRunIndexer } from "@/lib/autoindex";
import { handleError, json } from "@/lib/api";
import { invoiceView, quoteView, receiptView } from "@/lib/view";

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params;
    const db = await getDb();
    await maybeRunIndexer(db);
    const invoice = await getInvoiceByPublicToken(db, token);
    const latest = await listLatestQuote(db, invoice.id);
    const receipts = await listReceiptsForInvoice(db, invoice.id);
    return json({
      invoice: invoiceView(invoice),
      quote: latest ? quoteView(latest, invoice.localCurrency) : null,
      receipts: receipts.map(receiptView),
      serverTimeMs: Date.now(),
    });
  } catch (err) {
    return handleError(err);
  }
}
