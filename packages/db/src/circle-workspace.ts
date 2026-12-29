import { CIRCLE_TESTNET_USDC_ISSUER, verifyCircleTestnetRouter } from "@sottolink/stellar";
import type { Db } from "./client.js";
import { hashPassword, newId } from "./auth.js";
import { indexerRouteId } from "./indexer.js";
import { CIRCLE_TESTNET_USDC_SAC } from "@sottolink/stellar";

export const CIRCLE_WORKSPACE = { merchantId: "mer_circle_testnet", storeId: "store_circle_testnet" } as const;
export interface CircleWorkspaceInput { email: string; password: string; contractId: string; ownerAddress: string; settlementAddress: string; }

/** Explicit provisioning only. A distinct store/merchant with a brand-new owner,
 * not a modification of any legacy store, invoice, or historical balance. */
export async function provisionCircleWorkspace(db: Db, input: CircleWorkspaceInput, verify = verifyCircleTestnetRouter) {
  if (process.env.NEXT_PUBLIC_STELLAR_NETWORK !== "testnet") throw new Error("Set NEXT_PUBLIC_STELLAR_NETWORK=testnet for Circle workspace provisioning");
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || input.password.length < 16 || input.password.length > 200) throw new Error("Provide a distinct email and password of at least 16 characters");
  const verified = await verify(input);
  const { merchantId, storeId } = CIRCLE_WORKSPACE;
  return db.transaction(async tx => {
    const existing = await tx.query("select id from stores where id=$1 or contract_id=$2", [storeId, input.contractId]);
    const user = await tx.query("select id from users where lower(email)=$1", [email]);
    const merchant = await tx.query("select id from merchants where id=$1", [merchantId]);
    if (existing.rows.length || user.rows.length || merchant.rows.length) throw new Error("Circle workspace, router, or email already exists; refusing to overwrite");
    const userId = newId("usr");
    await tx.query("insert into merchants (id,name) values ($1,$2)", [merchantId, "SottoLink Circle Testnet"]);
    await tx.query(`insert into stores (id,merchant_id,name,display_currency,timezone,settlement_address,settlement_asset_code,settlement_asset_issuer,settlement_asset_kind,contract_id)
      values ($1,$2,$3,'GHS','Africa/Accra',$4,'USDC',$5,'credit',$6)`, [storeId, merchantId, "Circle Testnet workspace", input.settlementAddress, CIRCLE_TESTNET_USDC_ISSUER, input.contractId]);
    await tx.query("insert into users (id,email,name,password_hash) values ($1,$2,$3,$4)", [userId,email,"Circle Testnet owner",hashPassword(input.password)]);
    await tx.query("insert into memberships (id,user_id,merchant_id,store_id,role) values ($1,$2,$3,$4,'owner')", [newId("mem"),userId,merchantId,storeId]);
    await tx.query("insert into indexer_state (id,cursor,last_ledger) values ($1,null,$2)", [indexerRouteId("testnet", input.contractId, CIRCLE_TESTNET_USDC_SAC), Math.max(0,verified.latestLedger - 1)]);
    return { merchantId, storeId, userId, email, contractId: input.contractId, assetIssuer: CIRCLE_TESTNET_USDC_ISSUER };
  });
}

/** True only when the connected database has a Circle workspace and an owner who can sign in. */
export async function circleWorkspaceAvailable(db: Db): Promise<boolean> {
  const res = await db.query(
    `select s.id from stores s
       join memberships m on m.store_id = s.id and m.merchant_id = s.merchant_id and m.role = 'owner'
       join users u on u.id = m.user_id
      where s.id = $1 and s.merchant_id = $2 and s.settlement_asset_kind = 'credit'
        and s.settlement_asset_code = 'USDC' and s.settlement_asset_issuer = $3
        and s.contract_id is not null limit 1`,
    [CIRCLE_WORKSPACE.storeId, CIRCLE_WORKSPACE.merchantId, CIRCLE_TESTNET_USDC_ISSUER],
  );
  return res.rows.length > 0;
}

/** Opt-in cutover for the historical sample store only. Until a verified
 * Circle store/owner is actually present, keep the existing workflow usable. */
export async function circleNewInvoiceBlocked(db: Db, storeId: string | null): Promise<boolean> {
  if (process.env.NEXT_PUBLIC_STELLAR_NETWORK !== "testnet" || storeId !== "store_accra_main" || process.env.CIRCLE_REQUIRE_NEW_INVOICES !== "true") return false;
  const route = await db.query(
    `select s.id from stores s join memberships m on m.store_id=s.id and m.role='owner'
       where s.id=$1 and s.merchant_id=$2 and s.settlement_asset_kind='credit'
         and s.settlement_asset_code='USDC' and s.settlement_asset_issuer=$3
         and s.contract_id is not null limit 1`,
    [CIRCLE_WORKSPACE.storeId, CIRCLE_WORKSPACE.merchantId, CIRCLE_TESTNET_USDC_ISSUER],
  );
  return route.rows.length > 0;
}
