import type { Db } from "./client.js";
import { hashPassword } from "./auth.js";
import { getContractId, getSettlementAssetFromEnv } from "./config.js";

const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "sottolink-demo";

export interface SeedSummary {
  merchantId: string;
  storeId: string;
  users: { email: string; role: string; password: string }[];
  assetLabel: string;
  contractId: string | null;
}

/** Idempotent local/testnet demo seed. Never run against production data. */
export async function seed(db: Db): Promise<SeedSummary> {
  const merchantId = "mer_accra_threads";
  const storeId = "store_accra_main";
  const asset = getSettlementAssetFromEnv() ?? { kind: "native" as const };
  const contractId = getContractId();
  const assetCode = asset.kind === "native" ? "XLM" : asset.code!;
  const assetIssuer = asset.kind === "credit" ? asset.issuer! : null;
  const settlementAddress = contractId ?? "GCONTRACTNOTSET";

  await db.query(
    "insert into merchants (id, name) values ($1,$2) on conflict (id) do nothing",
    [merchantId, "Accra Threads"],
  );
  await db.query(
    `insert into stores (id, merchant_id, name, display_currency, timezone, settlement_address,
       settlement_asset_code, settlement_asset_issuer, settlement_asset_kind, contract_id, receipt_footer)
     values ($1,$2,$3,'GHS','Africa/Accra',$4,$5,$6,$7,$8,$9)
     on conflict (id) do nothing`,
    [
      storeId,
      merchantId,
      "Accra Threads — Osu",
      settlementAddress,
      assetCode,
      assetIssuer,
      asset.kind,
      contractId,
      "Thank you for supporting Ghanaian makers.",
    ],
  );

  const people = [
    { id: "usr_owner", email: "owner@sottolink.test", name: "Ama Mensah", role: "owner" },
    { id: "usr_cashier", email: "cashier@sottolink.test", name: "Kofi Boateng", role: "cashier" },
    { id: "usr_accountant", email: "accountant@sottolink.test", name: "Adjoa Owusu", role: "accountant" },
  ];
  const passwordHash = hashPassword(DEMO_PASSWORD);
  for (const person of people) {
    await db.query(
      `insert into users (id, email, name, password_hash) values ($1,$2,$3,$4)
       on conflict (id) do update set email = excluded.email, name = excluded.name`,
      [person.id, person.email, person.name, passwordHash],
    );
    await db.query(
      `insert into memberships (id, user_id, merchant_id, store_id, role) values ($1,$2,$3,$4,$5)
       on conflict (user_id, merchant_id) do nothing`,
      [`mem_${person.id}`, person.id, merchantId, storeId, person.role],
    );
  }

  // Delegated cashier refund authority: small cap, expires in 30 days.
  await db.query(
    `insert into cashier_delegations (id, merchant_id, store_id, cashier_user_id, refund_limit_minor, expires_at_ms)
     values ('del_cashier_demo',$1,$2,'usr_cashier',$3,$4)
     on conflict (store_id, cashier_user_id) do nothing`,
    [merchantId, storeId, "50000000", Date.now() + 30 * 24 * 60 * 60 * 1000],
  );

  const products = [
    { id: "prd_kente_tote", name: "Kente Tote Bag", price: "18000", sku: "AT-KTB" },
    { id: "prd_handwoven_scarf", name: "Handwoven Scarf", price: "12000", sku: "AT-HWS" },
    { id: "prd_shea_set", name: "Shea Butter Set", price: "8500", sku: "AT-SBS" },
  ];
  for (const product of products) {
    await db.query(
      `insert into products (id, store_id, name, sku, price_minor) values ($1,$2,$3,$4,$5)
       on conflict (id) do nothing`,
      [product.id, storeId, product.name, product.sku, product.price],
    );
  }

  return {
    merchantId,
    storeId,
    users: people.map((p) => ({ email: p.email, role: p.role, password: DEMO_PASSWORD })),
    assetLabel: asset.kind === "native" ? "XLM (native)" : `${assetCode}:${assetIssuer}`,
    contractId,
  };
}
