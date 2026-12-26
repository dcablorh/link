import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";

const file = pathToFileURL(resolve("docs/sottolink-walkthrough.html")).href;

test("offline walkthrough opens every screen without network access", async ({ page, context }) => {
  await context.setOffline(true);
  await page.setViewportSize({ width: 360, height: 800 });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const routes = [
    ["home", "Keep sales and payments in sync."], ["login", "Choose a demo role"],
    ["dashboard", "Merchant overview"], ["invoices", "Invoices"], ["new", "New invoice"],
    ["invoice/42", "Invoice #42"], ["payments", "Payments"], ["exceptions", "Exceptions"],
    ["refunds", "Refunds"], ["pos", "Point of sale"], ["catalog", "Catalog"],
    ["reports", "Daily report"], ["settings", "Store settings"], ["developers", "Developer settings"],
    ["pay/42", "Accra Threads"], ["receipt/41", "Example receipt"],
  ];
  for (const [route, heading] of routes) {
    await page.goto(`${file}#${route}`);
    await expect(page.getByRole("heading", { name: heading, exact: true, level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  }
  expect(errors).toEqual([]);
});

test("walkthrough creates an invoice and records an example receipt and refund", async ({ page }) => {
  await page.goto(`${file}#new`);
  await page.getByLabel("Customer").fill("Browser customer");
  await page.getByLabel("Item", { exact: true }).fill("Example product");
  await page.getByLabel("Unit GHS").fill("12.50");
  await page.getByRole("button", { name: "Save draft" }).click();
  await page.getByRole("button", { name: "Publish example" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Continue" }).click();
  await page.getByRole("link", { name: "Preview checkout" }).click();
  await page.getByRole("button", { name: "Review example payment" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Example receipt" })).toBeVisible();
  await page.goto(`${file}#refunds`);
  await page.getByLabel("Invoice").selectOption("43");
  await page.getByLabel("Amount in GHS").fill("2");
  await page.getByRole("button", { name: "Review refund" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Recorded example")).toBeVisible();
});
