import { Address, BASE_FEE, Contract, Networks, StrKey, TransactionBuilder, rpc } from "@stellar/stellar-sdk";
import { createHash } from "node:crypto";
import type { AssetId } from "@sottolink/domain";
import { createRpcServer } from "./client.js";
import { resolveNetwork } from "./network.js";
import { sacContractId } from "./assets.js";

/** Official Circle Stellar Testnet USDC, not the legacy custom test token. */
export const CIRCLE_TESTNET_USDC_ISSUER = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
export const CIRCLE_ROUTER_WASM_SHA256 = "72d5f10804ad3cce1998b7418b6189068e1ac263c2fcc8f242cf2be35f31a54c";
export const CIRCLE_TESTNET_USDC_SAC = "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";
export const CIRCLE_TESTNET_USDC: Readonly<AssetId> = Object.freeze({ kind: "credit", code: "USDC", issuer: CIRCLE_TESTNET_USDC_ISSUER });

/** Read-only verification; never initializes or mutates an existing router. */
export async function verifyCircleTestnetRouter(input: { contractId: string; ownerAddress: string; settlementAddress: string }): Promise<{ latestLedger: number }> {
  if (!StrKey.isValidContract(input.contractId) || !StrKey.isValidEd25519PublicKey(input.ownerAddress) || !StrKey.isValidEd25519PublicKey(input.settlementAddress)) {
    throw new Error("Invalid Circle router or wallet address");
  }
  const network = resolveNetwork();
  if (network.name !== "testnet" || network.passphrase !== Networks.TESTNET || sacContractId(CIRCLE_TESTNET_USDC, Networks.TESTNET) !== CIRCLE_TESTNET_USDC_SAC) {
    throw new Error("Circle QA workspace requires official Stellar Testnet USDC");
  }
  const server = createRpcServer(network);
  const identity = await server.getNetwork();
  if (identity.passphrase !== Networks.TESTNET || Number(identity.protocolVersion) < 30) throw new Error("Expected Protocol 30+ Stellar Testnet RPC");
  const wasm = await server.getContractWasmByContractId(input.contractId);
  if (createHash("sha256").update(wasm).digest("hex") !== CIRCLE_ROUTER_WASM_SHA256) throw new Error("Circle router executable is not the reviewed SottoLinkRouter");
  const account = await server.getAccount(input.ownerAddress);
  const contract = new Contract(input.contractId);
  for (const [fn, expected] of [["asset", CIRCLE_TESTNET_USDC_SAC], ["owner", input.ownerAddress], ["settlement", input.settlementAddress]] as const) {
    const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: Networks.TESTNET })
      .addOperation(contract.call(fn)).setTimeout(30).build();
    const sim = await server.simulateTransaction(tx);
    if (!rpc.Api.isSimulationSuccess(sim) || !sim.result?.retval || Address.fromScVal(sim.result.retval).toString() !== expected) {
      throw new Error(`Circle router ${fn} does not match expected configuration`);
    }
  }
  return { latestLedger: (await server.getHealth()).latestLedger };
}
