import { expect, test, type Page } from "@playwright/test";

// These tests create and cancel a disposable draft. Never run against a live site.
const target = new URL(process.env.SOTTOLINK_E2E_URL ?? "http://localhost:3000");
test.skip(!["localhost", "127.0.0.1", "[::1]"].includes(target.hostname) || process.env.SOTTOLINK_PERSONA_DISPOSABLE_DB !== "1", "Requires explicit opt-in to an isolated disposable local database");

async function signIn(page: Page, role: "Owner" | "Cashier" | "Accountant") {
  await page.goto("/login");
  await page.getByRole("button", { name: new RegExp(`· ${role}`) }).click();
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: /^Good day/ })).toBeVisible();
}

test("invalid invoices show a field error immediately and do not submit; private draft survives internal navigation only", async ({ page }) => {
  await signIn(page, "Owner");
  await page.goto("/invoices/new");
  await page.getByLabel("Description", { exact: true }).fill("Local unsaved QA");
  await page.getByLabel("Customer contact (optional, private)").fill("qa@example.invalid");
  await page.getByLabel("Internal notes (optional, never public)").fill("Local private note");
  await page.getByLabel("Unit price (GHS)").fill("19.99");
  await page.getByLabel("Qty", { exact: true }).fill("999999999");
  await expect(page.getByLabel("Qty", { exact: true })).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("button", { name: "Create & publish" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Save as draft" })).toBeDisabled();
  await page.getByLabel("Qty", { exact: true }).fill("3");
  await page.getByLabel("Discount (GHS)", { exact: true }).fill("60");
  await expect(page.getByLabel("Discount (GHS)", { exact: true })).toHaveAttribute("aria-invalid", "true");
  await page.getByLabel("Discount (GHS)", { exact: true }).fill("2");
  await page.getByLabel("Invoice discount (GHS)").fill("7.50");
  await page.getByLabel("Tax rate (%)").fill("12.5");
  await expect(page.getByText("56.78 GHS", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save as draft" })).toBeEnabled();
  await page.getByRole("link", { name: "Back to invoices" }).click();
  await page.getByRole("link", { name: "New invoice" }).click();
  await expect(page.getByLabel("Description", { exact: true })).toHaveValue("Local unsaved QA");
  await expect(page.getByLabel("Customer contact (optional, private)")).toHaveValue("qa@example.invalid");
  await expect(page.getByLabel("Internal notes (optional, never public)")).toHaveValue("Local private note");
  expect(await page.evaluate(() => JSON.stringify({ ...sessionStorage, ...localStorage }).includes("qa@example.invalid"))).toBe(false);
  await expect(page.getByText(/Save as draft before refreshing/)).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await signIn(page, "Cashier");
  await page.goto("/invoices/new");
  await expect(page.getByLabel("Description", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("Customer contact (optional, private)")).toHaveValue("");
});

test("POS retains cart on navigation and reload, with SKU search and distinct quick-sale labels", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await signIn(page, "Cashier");
  await page.goto("/pos");
  await page.getByLabel("Search products").fill("  at-ktb  ");
  await expect(page.getByRole("button", { name: /Kente Tote Bag/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Handwoven Scarf/ })).toHaveCount(0);
  await page.getByRole("button", { name: /Kente Tote Bag/ }).click();
  await page.getByLabel("Quick amount in GHS").fill("0.01");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByLabel("Quick amount in GHS").fill("12.50");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("button", { name: "Increase Custom sale, 0.01 GHS, line 2" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Increase Custom sale, 12.50 GHS, line 3" })).toBeVisible();
  await expect(page.getByText("192.51 GHS", { exact: true })).toBeVisible();
  const reveal = page.getByRole("button", { name: "Show navigation" });
  if (await reveal.isVisible()) await reveal.click();
  const nav = page.getByRole("navigation", { name: "Primary mobile" });
  await nav.getByRole("link", { name: "Invoices" }).click();
  await nav.getByRole("link", { name: "POS" }).click();
  await expect(page.getByText("192.51 GHS", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("192.51 GHS", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.getByRole("button", { name: "Sign out" }).click();
  await signIn(page, "Owner");
  await page.goto("/pos");
  await expect(page.getByText("Cart is empty.")).toBeVisible();
});

test("cancelled invoices have no active payment controls and accountant can review report labels", async ({ page }) => {
  await signIn(page, "Owner");
  // Local test database only: create a disposable draft, then cancel it. No
  // external wallet, published checkout or on-chain transaction.
  await page.goto("/invoices/new");
  await page.getByLabel("Description", { exact: true }).fill("Local cancellation regression fixture");
  await page.getByLabel("Unit price (GHS)").fill("1");
  await page.getByRole("button", { name: "Save as draft" }).click();
  await expect(page).toHaveURL(/\/invoices\/[^/]+$/);
  await page.getByRole("button", { name: "Cancel draft", exact: true }).click();
  await page.getByRole("button", { name: "Confirm cancellation" }).click();
  await expect(page.getByText("Payment link closed")).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy payment link" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Copy W address" })).toHaveCount(0);
  await expect(page.getByRole("img", { name: "QR code for the invoice payment link" })).toHaveCount(0);
  await page.getByRole("button", { name: "Sign out" }).click();
  await signIn(page, "Accountant");
  await page.goto("/reports");
  await expect(page.getByText(/Gross invoice estimates include all invoices created/)).toBeVisible();
});

test("keyboard line removal retains focus; catalog controls are distinct and reject invalid values immediately", async ({ page }) => {
  await signIn(page, "Owner");
  await page.goto("/invoices/new");
  await page.getByLabel("Description", { exact: true }).fill("Local focus fixture");
  await page.getByRole("button", { name: "+ Add line item" }).click();
  await page.getByRole("button", { name: "Remove line 2" }).press("Enter");
  await expect(page.getByLabel("Description", { exact: true })).toBeFocused();
  await page.getByRole("link", { name: "Catalog", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Archive / })).toHaveCount(3);
  await expect(page.getByRole("button", { name: /Archive Kente Tote Bag/ })).toHaveCount(1);
  await expect(page.getByRole("button", { name: /Archive Shea Butter Set/ })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Add product" })).toBeDisabled();
  await page.getByLabel("Product name").fill("Local unsubmitted validation");
  await page.getByLabel("Price (GHS)").fill("-1");
  await expect(page.getByLabel("Price (GHS)")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("button", { name: "Add product" })).toBeDisabled();
  await expect(page.getByText("Enter a non-negative price with up to two decimal places.")).toBeVisible();
  await page.getByLabel("Price (GHS)").fill("1.01");
  await expect(page.getByLabel("Price (GHS)")).not.toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("button", { name: "Add product" })).toBeEnabled();
  // Never submit the local draft/product.
});
