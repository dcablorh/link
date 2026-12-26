"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Money, Notice } from "@sottolink/ui";
import { CopyButton } from "./CopyButton";

interface PaymentProps {
  token: string;
  quote: { id: string; expiresAtMs: number; assetAmountMinor: string; assetDecimals: number; assetCode: string };
  destination: string;
  receiptHashes: string[];
  refreshStatus: () => Promise<void>;
}

interface PreparedPayment {
  address: string;
  xdr: string;
  maxTime: number;
  feeStroops: string;
  quoteId: string;
}

interface PendingPayment {
  hash: string;
  maxTime: number;
}

const rpcUrl = "https://soroban-testnet.stellar.org";

function readPending(key: string): PendingPayment | null {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  const value = JSON.parse(raw) as PendingPayment;
  if (!/^[a-f0-9]{64}$/.test(value.hash) || !Number.isSafeInteger(value.maxTime)) {
    throw new Error("Saved payment status could not be read.");
  }
  return value;
}

export function WalletPayment({ token, quote, destination, receiptHashes, refreshStatus }: PaymentProps) {
  const key = `sottolink:testnet-payment:${token}`;
  const [prepared, setPrepared] = useState<PreparedPayment | null>(null);
  const [pending, setPending] = useState<PendingPayment | null>(null);
  const [busy, setBusy] = useState<"prepare" | "sign" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [finalized, setFinalized] = useState(false);
  const [ready, setReady] = useState(false);
  const executing = useRef(false);
  const current = prepared?.quoteId === quote.id && Date.now() < prepared.maxTime * 1000 ? prepared : null;
  const receiptIndexed = pending !== null && receiptHashes.includes(pending.hash);

  useEffect(() => {
    function sync() {
      try {
        setPending(readPending(key));
        setReady(true);
      } catch {
        setMessage("Payment recovery needs browser storage. Enable it and reload checkout.");
        setReady(false);
      }
    }
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key]);

  useEffect(() => {
    if (!pending) return;
    if (receiptIndexed) {
      localStorage.removeItem(key);
      setPending(null);
      setFinalized(false);
      return;
    }

    const payment = pending;
    let active = true;
    let checking = false;
    async function check() {
      if (checking) return;
      checking = true;
      try {
        const { rpc } = await import("@stellar/stellar-sdk");
        const result = await new rpc.Server(rpcUrl).getTransaction(payment.hash);
        if (!active) return;
        if (result.status === "SUCCESS") {
          setFinalized(true);
          await refreshStatus();
        } else if (
          result.status === "FAILED" ||
          (result.status === "NOT_FOUND" &&
            Number(result.latestLedgerCloseTime) > payment.maxTime + 10 &&
            Number(result.oldestLedgerCloseTime) < payment.maxTime)
        ) {
          localStorage.removeItem(key);
          setPending(null);
          setFinalized(false);
          setMessage(result.status === "FAILED" ? "The ledger rejected this payment. You can try again." : "The transaction expired without appearing on the ledger. You can try again.");
          await refreshStatus();
        }
      } catch {
        // Keep the existing hash blocked until the ledger can resolve its outcome.
      } finally {
        checking = false;
      }
    }
    void check();
    const timer = window.setInterval(() => void check(), 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [key, pending, receiptIndexed, refreshStatus]);

  async function reviewPayment() {
    if (executing.current) return;
    executing.current = true;
    setBusy("prepare");
    setMessage(null);
    try {
      if (readPending(key)) return;
      const { getNetworkDetails, isConnected, requestAccess } = await import("@stellar/varial-sdk");
      if (!(await isConnected()).isConnected) throw new Error("Open checkout in a browser with the Varial wallet extension.");
      const { address, error } = await requestAccess();
      if (error || !address) throw new Error("Wallet access was not granted. You can connect again.");
      const walletNetwork = await getNetworkDetails();
      const { Networks } = await import("@stellar/stellar-sdk");
      if (walletNetwork.error || walletNetwork.networkPassphrase !== Networks.TESTNET) {
        throw new Error("Switch your wallet to Stellar Testnet and try again.");
      }

      const response = await fetch(`/api/pay/${token}/prepare`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ address, quoteId: quote.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message ?? "Could not prepare payment.");
      setPrepared({ address, xdr: data.xdr, maxTime: data.maxTime, feeStroops: data.feeStroops, quoteId: quote.id });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not connect your wallet.");
    } finally {
      executing.current = false;
      setBusy(null);
    }
  }

  async function confirmPayment() {
    if (!current || executing.current) return;
    const payment = current;
    executing.current = true;
    setBusy("sign");
    setMessage(null);
    try {
      if (readPending(key)) return;
      if (Date.now() >= payment.maxTime * 1000) throw new Error("The transaction expired. Review a fresh payment.");
      const { signTransaction } = await import("@stellar/varial-sdk");
      const { Networks, Transaction, TransactionBuilder, rpc } = await import("@stellar/stellar-sdk");
      const signed = await signTransaction(payment.xdr, {
        address: payment.address,
        networkPassphrase: Networks.TESTNET,
      });
      if (signed.error || !signed.signedTxXdr) throw new Error("Wallet signing was cancelled. You can review the payment again.");
      const original = TransactionBuilder.fromXDR(payment.xdr, Networks.TESTNET);
      const tx = TransactionBuilder.fromXDR(signed.signedTxXdr, Networks.TESTNET);
      const hashOf = (transaction: typeof original) =>
        Array.from(transaction.hash(), (byte) => byte.toString(16).padStart(2, "0")).join("");
      const hash = hashOf(tx);
      if (!(tx instanceof Transaction) || hash !== hashOf(original) || tx.signatures.length === 0) {
        throw new Error("The wallet returned a different transaction. Review the payment again.");
      }
      if (Date.now() >= payment.maxTime * 1000) throw new Error("The transaction expired while waiting for approval.");
      const attempt = { hash, maxTime: payment.maxTime };
      // Record the exact envelope hash before the network call can have an unknown outcome.
      const submit = async () => {
        if (readPending(key)) return;
        localStorage.setItem(key, JSON.stringify(attempt));
        setPending(attempt);
        try {
          await new rpc.Server(rpcUrl).sendTransaction(tx);
        } catch {
          // The ledger poll resolves timeouts without submitting a second payment.
        }
      };
      if (navigator.locks) await navigator.locks.request(key, submit);
      else await submit();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not approve payment.");
    } finally {
      executing.current = false;
      setPrepared(null);
      setBusy(null);
    }
  }

  return (
    <div className="space-y-3">
      {pending ? (
        <div role="status" className="sl-feedback space-y-2 rounded-[16px] border border-accent/20 bg-surface p-4">
          <p className="text-sm font-medium">{finalized ? "Transfer finalized. Waiting for the invoice receipt." : "Waiting for ledger confirmation"}</p>
          <p className="break-all font-mono text-xs text-muted">{pending.hash}</p>
          <CopyButton value={pending.hash} label="Copy transaction hash" />
        </div>
      ) : current ? (
        <section aria-label="Review wallet payment" className="sl-feedback space-y-3 rounded-[16px] border border-line bg-surface p-4 shadow-[var(--shadow-card)]">
          <h2 className="text-sm font-semibold">Review payment</h2>
          <dl className="grid gap-2 text-sm">
            <div><dt className="text-muted">Network</dt><dd className="font-medium">Stellar Testnet</dd></div>
            <div><dt className="text-muted">Send</dt><dd><Money amount={quote.assetAmountMinor} decimals={quote.assetDecimals} code={quote.assetCode} /></dd></div>
            <div><dt className="text-muted">Destination</dt><dd className="break-all font-mono text-xs">{destination}</dd></div>
            <div><dt className="text-muted">Maximum network fee</dt><dd><Money amount={current.feeStroops} decimals={7} code="XLM" /></dd></div>
          </dl>
          <Button className="w-full" onClick={confirmPayment} disabled={busy !== null}>
            {busy === "sign" ? "Waiting for wallet approval…" : "Approve in wallet"}
          </Button>
          <Button className="w-full" variant="secondary" onClick={() => setPrepared(null)} disabled={busy !== null}>Cancel</Button>
        </section>
      ) : (
        <Button className="w-full" disabled={!ready || busy !== null || Date.now() >= quote.expiresAtMs} onClick={reviewPayment}>
          {busy === "prepare" ? "Preparing payment…" : "Pay with Varial wallet"}
        </Button>
      )}
      {message ? <div role="alert"><Notice tone="warning">{message}</Notice></div> : null}
    </div>
  );
}
