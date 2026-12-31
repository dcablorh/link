import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark, BrandIcon } from "@/components/BrandIcon";
import { Card } from "@sottolink/ui";
import { getDb, getReceiptByPublicId } from "@sottolink/db";
import { DomainError } from "@sottolink/domain";
import { receiptTime } from "@/lib/display";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Receipt — SottoLink" };

export default async function ReceiptPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = await getDb();
  try {
    const receipt = await getReceiptByPublicId(db, token);
    const decimals = 7;
    const amount = BigInt(receipt.amountMinor);
    const base = 10n ** BigInt(decimals);
    const whole = amount / base;
    const frac = (amount % base).toString().padStart(decimals, "0").replace(/0+$/, "");
    const amountLabel = frac.length > 0 ? `${whole.toString()}.${frac}` : whole.toString();
    const networkLabel = receipt.network === "testnet" ? "Stellar Testnet" : receipt.network;
    const explorer = `https://stellar.expert/explorer/${receipt.network}/tx/${receipt.txHash}`;

    return (
      <main className="customer-view flex min-h-screen items-start justify-center px-4 py-10">
        <div className="w-full max-w-lg">
          <div className="hero-field mb-5 rounded-[28px] border border-white p-6 text-center shadow-[var(--shadow-preview)]">
            <BrandMark className="mx-auto mb-3 h-12 w-12"/><span className="inline-flex items-center gap-1.5 rounded-full border border-ok/25 bg-ok/10 px-3 py-1 text-[12px] font-medium text-ok">
              <BrandIcon name="check" className="h-4 w-4"/> Verified on-chain settlement
            </span>
            <h1 className="mt-3 text-2xl font-semibold">{receipt.merchantName}</h1>
            <p className="text-sm text-muted">{receipt.storeName}</p>
          </div>
          <Card className="p-6">
            <div className="sl-paper rounded-[20px] bg-cloud p-5 text-center">
              <p className="text-[13px] text-muted">Amount received</p>
              <p className="text-3xl font-semibold tabular-nums">
                {amountLabel} <span className="text-base font-medium text-muted">{receipt.assetLabel.split(":")[0]}</span>
              </p>
              <p className="mt-1 break-all text-[12px] text-muted">{receipt.assetLabel}</p>
            </div>
            <dl className="mt-6 space-y-3 text-sm">
              <div className="flex justify-between gap-3 border-b border-line pb-2">
                <dt className="text-muted">Invoice reference</dt>
                <dd className="font-medium tabular-nums">#{receipt.invoiceSeq}</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-line pb-2">
                <dt className="text-muted">Network</dt>
                <dd className="font-medium">{networkLabel}</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-line pb-2">
                <dt className="text-muted">Ledger</dt>
                <dd className="tabular-nums">{receipt.ledgerSequence}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 border-b border-line pb-2">
                <dt className="text-muted">Ledger close time (UTC)</dt>
                <dd className="min-w-0 [overflow-wrap:anywhere]"><time dateTime={receiptTime(receipt.ledgerCloseTimeMs)}>{receiptTime(receipt.ledgerCloseTimeMs)}</time> <span className="block text-[12px] text-muted">({receipt.ledgerCloseTimeMs} ms)</span></dd>
              </div>
              <div className="border-b border-line pb-2">
                <dt className="text-muted">Transaction hash</dt>
                <dd className="mt-1 break-all font-mono text-[12px]">{receipt.txHash}</dd>
                <a href={explorer} target="_blank" rel="noreferrer noopener" className="mt-1 inline-block text-[13px] font-medium text-accent underline underline-offset-2">
                  View on Stellar Expert
                </a>
              </div>
              <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
                <dt className="text-muted">Receipt issued (UTC)</dt>
                <dd className="min-w-0 [overflow-wrap:anywhere]"><time dateTime={receiptTime(receipt.issuedAtMs)}>{receiptTime(receipt.issuedAtMs)}</time></dd>
              </div>
            </dl>
            <p className="mt-5 text-[12px] text-muted">
              This receipt is issued only after the payment was verified in a finalized ledger event. Line items and customer details are kept private.
            </p>
          </Card>
          <p className="mt-4 text-center text-[13px] text-muted">
            <Link href="/" className="underline underline-offset-2">SottoLink</Link> · Payment receipt
          </p>
        </div>
      </main>
    );
  } catch (err) {
    return (
      <main className="customer-view flex min-h-screen items-center justify-center px-4">
        <div className="max-w-md rounded-card border border-line bg-surface p-6 text-center">
          <h1 className="text-xl font-semibold">Receipt not found</h1>
          <p className="mt-2 text-sm text-muted">
            {err instanceof DomainError ? "This receipt link is invalid or has not been issued yet." : "We could not load this receipt."}
          </p>
        </div>
      </main>
    );
  }
}
