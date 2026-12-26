import {
  Address, BASE_FEE, Contract, Networks, StrKey, TransactionBuilder, nativeToScVal,
} from "@stellar/stellar-sdk";
import { getDb, getInvoiceByPublicToken, listLatestQuote } from "@sottolink/db";
import {
  createRpcServer, encodeMuxedContractAddress, resolveNetwork, sacContractId,
} from "@sottolink/stellar";
import { z } from "zod";
import { errorResponse, handleError, json } from "@/lib/api";

const paymentRequest = z.object({
  address: z.string().refine(StrKey.isValidEd25519PublicKey),
  quoteId: z.string().min(1).max(100),
});

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const parsed = paymentRequest.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return errorResponse("VALIDATION_ERROR", "Check your wallet address and quote.", 400);

    const { token } = await params;
    const db = await getDb();
    const invoice = await getInvoiceByPublicToken(db, token);
    if (!["open", "partially_paid"].includes(invoice.status) || !invoice.contractId) {
      return errorResponse("INVOICE_NOT_PAYABLE", "This invoice cannot accept a wallet payment.", 409);
    }

    const quote = await listLatestQuote(db, invoice.id);
    const now = Date.now();
    const deadline = Math.min(quote?.expiresAtMs ?? 0, invoice.dueAtMs ?? Infinity, now + 90_000);
    const maxTime = Math.floor(deadline / 1000) - 1;
    if (!quote || quote.id !== parsed.data.quoteId || maxTime * 1000 <= now) {
      return errorResponse("QUOTE_EXPIRED", "Refresh the rate before paying.", 409);
    }
    const outstanding = (invoice.expectedAssetMinor ?? 0n) - invoice.receivedMinor;
    if (quote.assetAmountMinor <= 0n || quote.assetAmountMinor > outstanding) {
      return errorResponse("QUOTE_CHANGED", "The balance changed. Refresh your quote before paying.", 409);
    }

    const network = resolveNetwork();
    if (network.name !== "testnet" || network.passphrase !== Networks.TESTNET) {
      return errorResponse("NETWORK_UNAVAILABLE", "Wallet payments are available on Stellar Testnet.", 503);
    }

    const server = createRpcServer(network);
    const identity = await server.getNetwork();
    if (identity.passphrase !== Networks.TESTNET || Number(identity.protocolVersion) < 30) {
      return errorResponse("NETWORK_UNAVAILABLE", "The configured RPC cannot prepare a Testnet CAP-84 payment.", 503);
    }

    const { address } = parsed.data;
    const destination = encodeMuxedContractAddress(invoice.contractId, invoice.invoiceSeq);
    const sac = new Contract(sacContractId(invoice.asset, network.passphrase));
    const account = await server.getAccount(address).catch(() => null);
    if (!account) {
      return errorResponse("WALLET_UNAVAILABLE", "Could not load your wallet account on Stellar Testnet.", 409);
    }
    const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: network.passphrase })
      .addOperation(sac.call(
        "transfer",
        Address.fromString(address).toScVal(),
        Address.fromString(destination).toScVal(),
        nativeToScVal(quote.assetAmountMinor, { type: "i128" }),
      ))
      .setTimebounds(0, maxTime)
      .build();

    const prepared = await server.prepareTransaction(tx).catch(() => null);
    if (!prepared || maxTime * 1000 <= Date.now()) {
      return errorResponse("PAYMENT_UNAVAILABLE", "Could not prepare payment. Check your balance, asset trustline, and quote.", 409);
    }
    return json({ xdr: prepared.toXDR(), maxTime, feeStroops: prepared.fee });
  } catch (err) {
    return handleError(err);
  }
}
