import { describe, expect, it } from "vitest";
import { Address, Asset, Keypair, StrKey, nativeToScVal, xdr } from "@stellar/stellar-sdk";
import {
  encodeMuxedContractAddress,
  parseDestination,
  isMuxedContractAddress,
  toAssetId,
  parseRpcEvent,
  parseLedgerCloseTimeMs,
  decodeSacTransfer,
  resolveNetwork,
  toVerifiedPaymentEvent,
} from "../src/index.js";

const CONTRACT = "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD2KM";
const OTHER_CONTRACT = "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFCT4";

describe("CAP-84 muxed contract addresses", () => {
  it("round-trips a W address with contract id and uint64 invoice id", () => {
    const w = encodeMuxedContractAddress(CONTRACT, 42n);
    expect(w.startsWith("W")).toBe(true);
    expect(isMuxedContractAddress(w)).toBe(true);
    expect(parseDestination(w)).toEqual({ kind: "muxed_contract", contractId: CONTRACT, invoiceId: 42n });
  });

  it("encodes the maximum uint64 id", () => {
    const max = (1n << 64n) - 1n;
    const w = encodeMuxedContractAddress(CONTRACT, max);
    expect(parseDestination(w)).toEqual({ kind: "muxed_contract", contractId: CONTRACT, invoiceId: max });
  });

  it("rejects invalid contract ids and invoice ids", () => {
    expect(() => encodeMuxedContractAddress("GNOTACONTRACT", 1n)).toThrow();
    expect(() => encodeMuxedContractAddress(CONTRACT, 0n)).toThrow();
    expect(() => encodeMuxedContractAddress(CONTRACT, 1n << 64n)).toThrow();
  });

  it("parses plain contract, account and muxed account destinations", () => {
    expect(parseDestination(CONTRACT)).toEqual({ kind: "contract", contractId: CONTRACT });
    const kp = Keypair.random();
    expect(parseDestination(kp.publicKey())).toEqual({ kind: "account", address: kp.publicKey() });
  });

  it("produces distinct W addresses for two invoices on the same contract", () => {
    const a = encodeMuxedContractAddress(CONTRACT, 100n);
    const b = encodeMuxedContractAddress(CONTRACT, 101n);
    expect(a).not.toBe(b);
    expect(encodeMuxedContractAddress(OTHER_CONTRACT, 100n)).not.toBe(a);
  });

  it("rejects malformed addresses instead of trusting the W prefix", () => {
    expect(() => parseDestination("WNOTAREALADDRESS")).toThrow();
  });
});

describe("assets", () => {
  it("builds native and credit asset ids and validates issuers", () => {
    expect(toAssetId({ code: "XLM" })).toEqual({ kind: "native" });
    const issuer = Keypair.random().publicKey();
    expect(toAssetId({ code: "USDC", issuer })).toEqual({ kind: "credit", code: "USDC", issuer });
    expect(() => toAssetId({ code: "USDC", issuer: "not-an-issuer" })).toThrow();
    expect(() => toAssetId({ code: "USDC" })).toThrow();
  });
});

describe("SAC transfer event decoding", () => {
  const from = Keypair.random().publicKey();
  const to = Keypair.random().publicKey();
  const toW = encodeMuxedContractAddress(CONTRACT, 42n);

  it("decodes a transfer to a CAP-84 W address", () => {
    const topics = [
      xdr.ScVal.scvSymbol("transfer"),
      Address.fromString(from).toScVal(),
      Address.fromString(CONTRACT).toScVal(),
    ];
    const value = xdr.ScVal.scvMap([
      new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol("amount"), val: nativeToScVal(85_000_000n, { type: "i128" }) }),
      new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol("to_muxed_id"), val: nativeToScVal(42n, { type: "u64" }) }),
    ]);
    const decoded = decodeSacTransfer(topics, value);
    expect(decoded).toEqual({ from, to: toW, amountMinor: 85_000_000n });

    const event = parseRpcEvent(
      {
        txHash: "deadbeef",
        ledger: 123,
        ledgerClosedAt: "2026-12-24T12:00:00.123Z",
        transactionIndex: 1,
        operationIndex: 2,
        topic: topics,
        value,
      },
      { kind: "native" },
      "testnet",
    );
    expect(event).not.toBeNull();
    expect(event!.destination).toEqual({ kind: "muxed_contract", contractId: CONTRACT, invoiceId: 42n });
    expect(event!.ledgerCloseTimeMs).toBe(BigInt(Date.parse("2026-12-24T12:00:00.123Z")));
  });

  it("ignores non-transfer events", () => {
    const topics = [
      xdr.ScVal.scvSymbol("approve"),
      Address.fromString(from).toScVal(),
      Address.fromString(to).toScVal(),
    ];
    expect(decodeSacTransfer(topics, xdr.ScVal.scvI128(new xdr.Int128Parts({ hi: xdr.Int64.fromString("0"), lo: xdr.Uint64.fromString("0") })))).toBeNull();
  });
});

describe("network config", () => {
  it("defaults to testnet with the SDF passphrase", () => {
    const net = resolveNetwork({});
    expect(net.name).toBe("testnet");
    expect(net.passphrase).toBe("Test SDF Network ; September 2015");
  });

  it("preserves millisecond timestamps", () => {
    expect(parseLedgerCloseTimeMs("2026-12-24T12:00:00.999Z")).toBe(1798113600999n);
  });
});

describe("CAP-67/CAP-84 live Protocol 30 SAC map transfer event", () => {
  it("reconstructs W... muxed contract destination from C... topic + to_muxed_id map payload", () => {
    const contractId = "CAXZAUON4DDX34MPGE7AND2DCAUYJFXKWIQBA6Z57WV5RG27ZSELZR3V";
    const from = "GA6DGHJJEAXTPWQXNUKJO5NVDFEOGFCYIJML36G6QCAY5GGOJQ7JT4QY";
    const topics = [
      nativeToScVal("transfer", { type: "symbol" }),
      Address.fromString(from).toScVal(),
      Address.fromString(contractId).toScVal(),
      nativeToScVal("USDC:GCKJP4MXA4327UZZW2NY3NKPW7C6S5D7VSI5OSDF7XRZN6IFFDCXBSXJ", { type: "string" }),
    ];
    const value = nativeToScVal(
      { amount: 100_000_000n, to_muxed_id: 1n },
      { type: { amount: ["symbol", "i128"], to_muxed_id: ["symbol", "u64"] } as any },
    );
    const ev = toVerifiedPaymentEvent({
      network: "testnet",
      txHash: "e462aebf43f90534eeb7746f1891c2d51722a5daa1c681f51d68b6cf1a5bcd4c",
      eventIndex: 0,
      ledgerSequence: 6445212,
      ledgerCloseTimeMs: 1766713719000n,
      asset: { kind: "credit", code: "USDC", issuer: "GCKJP4MXA4327UZZW2NY3NKPW7C6S5D7VSI5OSDF7XRZN6IFFDCXBSXJ" },
      topic: topics,
      value,
    });
    expect(ev).not.toBeNull();
    expect(ev!.amountMinor).toBe(100_000_000n);
    expect(ev!.destination).toEqual({
      kind: "muxed_contract",
      contractId,
      invoiceId: 1n,
    });
  });
});
