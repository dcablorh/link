import { afterAll, beforeAll, expect, it, vi } from "vitest";
import * as React from "react";

(globalThis as any).React = React;
import { renderToStaticMarkup } from "react-dom/server";

const state = vi.hoisted(() => ({ db: null as any, fail: false }));

vi.mock("@sottolink/db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@sottolink/db")>();
  return {
    ...actual,
    getDb: async () => {
      if (state.fail) throw new Error("database unavailable");
      return state.db;
    },
  };
});
vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {} }) }));
vi.mock("@/components/LoginForm", async () => await import("../components/LoginForm"));
vi.mock("@/components/BrandIcon", async () => await import("../components/BrandIcon"));

import { createDb, migrate, seed, provisionCircleWorkspace } from "@sottolink/db";
import LoginPage from "../app/login/page";

const render = async () => renderToStaticMarkup(await LoginPage());

beforeAll(async () => {
  state.db = await createDb({ pgliteDir: "memory://" });
  await migrate(state.db);
  await seed(state.db);
});
afterAll(async () => { await state.db?.close(); });

it("offers Circle workspace sign-in only after that workspace exists", async () => {
  const original = process.env.NEXT_PUBLIC_STELLAR_NETWORK;
  process.env.NEXT_PUBLIC_STELLAR_NETWORK = "testnet";
  try {
    const before = await render();
    expect(before).not.toContain("Circle");
    expect(before).toContain("Ama · Owner");
    expect(before).toContain("Kofi · Cashier");
    expect(before).toContain("Adjoa · Accountant");

    await provisionCircleWorkspace(
      state.db,
      { email: "circle-login@example.invalid", password: "isolated-qa-password-long", contractId: "circle-test-router", ownerAddress: "owner", settlementAddress: "settlement" },
      async () => ({ latestLedger: 1000 }),
    );
    const after = await render();
    expect(after).toContain("Sign in to your Circle Testnet workspace");
    expect(after).toContain("Ama · Owner");

    state.fail = true;
    const failed = await render();
    expect(failed).not.toContain("Circle");
    expect(failed).toContain("Ama · Owner");
  } finally {
    state.fail = false;
    if (original === undefined) delete process.env.NEXT_PUBLIC_STELLAR_NETWORK;
    else process.env.NEXT_PUBLIC_STELLAR_NETWORK = original;
  }
});
