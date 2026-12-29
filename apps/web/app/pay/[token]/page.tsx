import type { Metadata } from "next";
import {
  createQuoteForInvoice,
  getDb,
  getInvoiceByPublicToken,
  listLatestQuote,
  listReceiptsForInvoice,
} from "@sottolink/db";
import { encodeMuxedContractAddress } from "@sottolink/stellar";
import { DomainError } from "@sottolink/domain";
import { CheckoutClient } from "@/components/CheckoutClient";
import { publicInvoiceView, quoteView } from "@/lib/view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Pay invoice — SottoLink" };

export default async function PayPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = await getDb();
  try {
    let invoice = await getInvoiceByPublicToken(db, token);
    let quote = await listLatestQuote(db, invoice.id);
    const payable = ["open", "partially_paid"].includes(invoice.status);
    if (!quote && payable) {
      try {
        quote = (await createQuoteForInvoice(db, { publicToken: token })).quote;
        invoice = await getInvoiceByPublicToken(db, token);
      } catch {
        quote = null;
      }
    }
    const receipts = await listReceiptsForInvoice(db, invoice.id);
    let wAddress: string | null = null;
    if (invoice.contractId) {
      try {
        wAddress = encodeMuxedContractAddress(invoice.contractId, invoice.invoiceSeq);
      } catch {
        wAddress = null;
      }
    }
    const assetLabel =
      invoice.asset.kind === "native"
        ? "XLM (native Stellar asset)"
        : `${invoice.asset.code} · issuer ${invoice.asset.issuer ?? "unknown"}`;

    return (
      <main className="customer-view min-h-screen px-4 py-8">
        <CheckoutClient
          token={token}
          initialInvoice={publicInvoiceView(invoice)}
          initialQuote={quote ? quoteView(quote, invoice.localCurrency) : null}
          initialReceipts={receipts.map((r) => ({
            publicToken: r.publicToken,
            amountMinor: r.amountMinor.toString(),
            txHash: r.txHash,
            ledgerSequence: r.ledgerSequence.toString(),
          }))}
          wAddress={wAddress}
          storeName={invoice.storeName ?? "Merchant"}
          assetLabel={assetLabel}
        />
      </main>
    );
  } catch (err) {
    const notFound = err instanceof DomainError;
    return (
      <main className="customer-view flex min-h-screen items-center justify-center px-4">
        <div className="max-w-md rounded-card border border-line bg-surface p-6 text-center">
          <h1 className="text-xl font-semibold">{notFound ? "Invoice not found" : "Checkout is unavailable"}</h1>
          <p className="mt-2 text-sm text-muted">
            {notFound
              ? "This payment link is invalid, was cancelled, or is still a draft. Ask the merchant for a new link."
              : "We could not load this invoice right now. Please try again in a moment."}
          </p>
        </div>
      </main>
    );
  }
}
