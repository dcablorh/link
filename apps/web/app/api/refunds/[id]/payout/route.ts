import { DomainError } from "@sottolink/domain";
import { getDb, getRefundById, markRefundSubmitted } from "@sottolink/db";
import { buildAndSignPayment, createHorizonServer, isAccountAddress, resolveNetwork } from "@sottolink/stellar";
import { TransactionBuilder } from "@stellar/stellar-sdk";
import { authenticateRequest, errorResponse, handleError, json } from "@/lib/api";
import { refundView } from "@/lib/view";

/**
 * Testnet-only refund payout. Explicitly gated by ENABLE_TESTNET_PAYOUTS=true and
 * a testnet-only payout wallet secret. Production refunds are signed by the merchant
 * wallet, never by the server.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await authenticateRequest(req, { mutation: true });
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    if (ctx.actor.role !== "owner") {
      return errorResponse("FORBIDDEN", "Only the owner can submit refunds", 403);
    }
    if (ctx.actor.storeId === "store_circle_testnet") {
      return errorResponse("FORBIDDEN", "Circle workspace refunds require its own verified merchant wallet; shared legacy payout credentials cannot be used.", 403);
    }
    const network = resolveNetwork();
    const payoutSecret = process.env.TESTNET_PAYOUT_SECRET;
    if (
      process.env.ENABLE_TESTNET_PAYOUTS !== "true" ||
      network.name !== "testnet" ||
      !payoutSecret
    ) {
      throw new DomainError(
        "FORBIDDEN",
        "Automated testnet payouts are disabled. Approve the refund and settle it from your own wallet.",
      );
    }
    if (network.passphrase !== "Test SDF Network ; September 2015") {
      throw new DomainError("VALIDATION_ERROR", "Testnet payout helper refuses to run on a non-testnet network");
    }

    const db = await getDb();
    const { id } = await params;
    const refund = await getRefundById(db, ctx.actor, id);
    if (refund.status !== "approved") {
      return errorResponse("INVALID_TRANSITION", `Refund is ${refund.status}; approve it before submitting`, 409);
    }
    if (!isAccountAddress(refund.destination)) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Refund destination must be a classic account address (G...) for the testnet classic payout helper",
        400,
      );
    }

    const built = await buildAndSignPayment({
      sourceSecret: payoutSecret,
      destination: refund.destination,
      amount: (Number(refund.amountMinor) / 1e7).toFixed(7),
      asset: refund.assetIssuer
        ? { code: refund.assetCode, issuer: refund.assetIssuer }
        : "native",
      memoText: `Refund ${refund.id}`.slice(0, 28),
      network,
    });
    const horizon = createHorizonServer(network);
    const tx = TransactionBuilder.fromXDR(built.xdr, network.passphrase);
    const submitted = await horizon.submitTransaction(tx);
    const hash = submitted.hash ?? built.hash;
    const updated = await markRefundSubmitted(db, refund.id, hash);
    return json({ refund: refundView(updated), txHash: hash });
  } catch (err) {
    if (err instanceof Error && /result_xdr|tx_bad|op_/.test(err.message)) {
      return errorResponse("PAYOUT_FAILED", `Stellar rejected the payout: ${err.message}`, 502);
    }
    return handleError(err);
  }
}
