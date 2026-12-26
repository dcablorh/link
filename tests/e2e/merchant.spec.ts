import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page, role: "Owner" | "Cashier" | "Accountant" = "Owner") {
  await page.goto("/login");
  await page.getByRole("button", { name: new RegExp(`· ${role}`) }).click();
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: /^Good day/ })).toBeVisible();
}

for (const width of [360, 768, 1440]) {
  test(`landing and merchant navigation at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Keep sales and payments in sync." })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (process.env.SOTTOLINK_E2E_SCREENSHOTS) {
      await page.screenshot({ path: info.outputPath("landing.png"), fullPage: true });
    }
    await page.getByRole("link", { name: "Open merchant demo" }).click();
    await expect(page.getByRole("heading", { name: "Merchant sign in" })).toBeVisible();
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByRole("heading", { name: /^Good day/ })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (process.env.SOTTOLINK_E2E_SCREENSHOTS) {
      await page.screenshot({ path: info.outputPath("dashboard.png"), fullPage: true });
    }
    if (width < 768) await page.getByText("More", { exact: true }).click();
    await page.getByRole("link", { name: "Reports", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Daily report" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Export CSV" })).toBeVisible();
  });
}

test("owner manages a product and a scoped key", async ({ page }) => {
  await signIn(page);
  const name = `Browser fixture ${Date.now()}`;
  await page.goto("/catalog");
  await page.getByLabel("Product name").fill(name);
  await page.getByLabel("Price (GHS)").fill("12.50");
  await page.getByRole("button", { name: "Add product" }).click();
  const product = page.getByRole("listitem").filter({ hasText: name });
  await expect(product).toBeVisible();
  await product.getByRole("button", { name: "Archive", exact: true }).click();
  await product.getByRole("button", { name: "Confirm archive" }).click();
  await expect(product.getByText("Archived", { exact: true })).toBeVisible();

  await page.goto("/developers");
  await page.getByLabel("Key name").fill(name);
  await page.getByRole("checkbox", { name: "Read invoices" }).check();
  await page.getByRole("button", { name: "Create API key" }).click();
  await expect(page.getByText("Copy this key before leaving. It is shown once.")).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();
  const key = page.getByRole("listitem").filter({ hasText: name });
  await key.getByRole("button", { name: "Revoke", exact: true }).click();
  await key.getByRole("button", { name: "Confirm revocation" }).click();
  await expect(key.getByText("Revoked", { exact: true })).toBeVisible();
});

test("cashier can reach POS but cannot open owner settings", async ({ page }) => {
  await signIn(page, "Cashier");
  await page.goto("/pos");
  await expect(page.getByRole("heading", { name: "Point of sale" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Cart" })).toBeVisible();
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Settings access required" })).toBeVisible();
});

test("checkout separates invoice and wallet details on phone and desktop", async ({ page }, info) => {
  test.skip(!process.env.SOTTOLINK_E2E_ROUTING, "Requires a seeded CAP-84 routing contract.");
  await signIn(page);
  const csrf = (await page.context().cookies()).find((cookie) => cookie.name === "sl_csrf")?.value;
  expect(csrf).toBeTruthy();
  const checkout = await page.evaluate(async (csrfToken) => {
    const response = await fetch("/api/pos/checkout", {
      method: "POST",
      headers: { "content-type": "application/json", "x-csrf-token": csrfToken },
      body: JSON.stringify({ items: [{ name: "Browser checkout fixture", priceMinor: "1", quantity: 1 }] }),
    });
    return { status: response.status, body: await response.json() };
  }, csrf!);
  expect(checkout.status).toBe(201);
  const { payPath } = checkout.body;
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(payPath);
    const wallet = page.getByRole("button", { name: "Pay with Varial wallet" });
    await expect(wallet).toBeEnabled();
    await expect(page.getByRole("heading", { name: "Pay on Stellar Testnet" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (process.env.SOTTOLINK_E2E_SCREENSHOTS) {
      await page.screenshot({ path: info.outputPath(`checkout-${width}.png`), fullPage: true });
    }
    await wallet.click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("Varial wallet extension");
  }
});
