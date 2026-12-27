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
    await expect(page.getByRole("heading", { name: "Every payment finds its invoice." })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (process.env.SOTTOLINK_E2E_SCREENSHOTS) {
      await page.screenshot({ path: info.outputPath("landing.png"), fullPage: true });
    }
    await page.getByRole("link", { name: "Open merchant demo" }).first().click();
    await expect(page.getByRole("heading", { name: "Merchant sign in" })).toBeVisible();
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByRole("heading", { name: /^Good day/ })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (process.env.SOTTOLINK_E2E_SCREENSHOTS) {
      await page.screenshot({ path: info.outputPath("dashboard.png"), fullPage: true });
    }
    if (width < 1024) await page.getByText("More", { exact: true }).click();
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
    await expect(page.getByRole("heading", { name: "Pay on Stellar" })).toBeVisible();
    await expect(page.getByText("Network: Stellar Testnet · No real funds", { exact: true })).toBeVisible();
    await expect(page.locator("header").getByText("Stellar Testnet", { exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (process.env.SOTTOLINK_E2E_SCREENSHOTS) {
      await page.screenshot({ path: info.outputPath(`checkout-${width}.png`), fullPage: true });
    }
    await wallet.click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("Varial wallet extension");
  }
});


test("mobile invoice list exposes amount and status without horizontal scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await signIn(page);
  await page.goto("/invoices/new");
  await page.getByLabel("Description", { exact: true }).fill("Responsive QA item");
  await page.getByLabel("Unit price (GHS)").fill("12.50");
  await page.getByLabel("Tax rate (%)").fill("12.5");
  await expect(page.getByText("14.06 GHS", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Save as draft" }).click();
  await expect(page).toHaveURL(/\/invoices\/[^/]+$/);
  await page.goto("/invoices?status=draft");
  const card = page.getByRole("list", { name: "Invoices", exact: true }).getByRole("listitem").first();
  await expect(card).toContainText("Local total");
  await expect(card).toContainText("Received");
  await expect(card).toContainText("Draft");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("publish failure retains the saved invoice instead of creating another draft", async ({ page }) => {
  await signIn(page);
  await page.goto("/invoices/new");
  await page.getByLabel("Description", { exact: true }).fill("Failed publish fixture");
  await page.getByLabel("Unit price (GHS)").fill("21.25");
  let createCalls = 0;
  page.on("request", request => {
    if (request.method() === "POST" && new URL(request.url()).pathname === "/api/invoices") createCalls++;
  });
  await page.route("**/api/invoices/*/publish", route => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: { message: "Fixture unavailable" } }) }));
  await page.getByRole("button", { name: "Create & publish" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("The invoice was saved");
  await expect(page.getByRole("button", { name: "Create & publish" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Save as draft" })).toBeDisabled();
  await page.getByRole("link", { name: /Open saved invoice/ }).click();
  await expect(page).toHaveURL(/\/invoices\/[^/]+$/);
  expect(createCalls).toBe(1);
});

test("accountant sees invoice history without create controls", async ({ page }) => {
  await signIn(page, "Accountant");
  await page.goto("/invoices");
  await expect(page.getByRole("link", { name: "New invoice" })).toHaveCount(0);
  await page.goto("/invoices/new");
  await expect(page.getByRole("heading", { name: "Invoice creation access required" })).toBeVisible();
});

test("redesigned controls honor reduced motion and mobile menu can close from keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Every payment finds its invoice." })).toBeVisible();
  expect(await page.locator(".hero-field").evaluateAll(elements => elements.map(el => getComputedStyle(el, "::before").animationName))).toEqual(["none", "none"]);
  await signIn(page);
  const nav = page.getByRole("navigation", { name: "Primary mobile" });
  const more = nav.getByText("More", { exact: true });
  await more.click();
  const reports = nav.getByRole("link", { name: "Reports" });
  await expect(reports).toBeVisible();
  await reports.focus();
  await reports.press("Escape");
  await expect(reports).not.toBeVisible();
  await expect(more).toBeFocused();
  expect(await page.locator(".sl-page").evaluate(el => getComputedStyle(el).animationName)).toBe("none");
});

test("invoice cancellation is reviewed and can be dismissed without a mutation", async ({ page }) => {
  await signIn(page);
  await page.goto("/invoices/new");
  await page.getByLabel("Description", { exact: true }).fill("Cancel review fixture");
  await page.getByLabel("Unit price (GHS)").fill("11");
  await page.getByRole("button", { name: "Save as draft" }).click();
  await expect(page).toHaveURL(/\/invoices\/[^/]+$/);
  let cancelRequests = 0;
  page.on("request", request => { if (request.method() === "POST" && new URL(request.url()).pathname.endsWith("/cancel")) cancelRequests++; });
  await page.getByRole("button", { name: "Cancel draft", exact: true }).click();
  await expect(page.getByText("Cancel this draft?", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Keep invoice", exact: true }).click();
  await expect(page.getByText("Cancel this draft?", { exact: true })).not.toBeVisible();
  expect(cancelRequests).toBe(0);
});

test("public landing navigation, full section story and FAQ work on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto("/");
  const disclosure = page.locator("header details");
  await disclosure.getByText("Menu", { exact: true }).click();
  await disclosure.getByRole("link", { name: "For teams" }).click();
  await expect(page).toHaveURL(/#teams$/);
  await expect(disclosure.getByRole("link", { name: "For teams" })).not.toBeVisible();
  await expect(page.getByRole("heading", { name: "The right tools for the right person." })).toBeVisible();
  await disclosure.getByText("Menu", { exact: true }).click();
  await disclosure.getByRole("link", { name: "FAQ" }).click();
  await expect(page).toHaveURL(/#faq$/);
  await page.getByText("What does SottoLink do?", { exact: true }).click();
  await expect(page.getByText("It helps a merchant create an invoice, share a Stellar checkout, and match finalized transfers to the correct invoice.", { exact: false })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Resources footer navigation" }).getByRole("link", { name: "Merchant demo" })).toHaveAttribute("href", "/login");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("tonal gradients and editorial network disclosure remain consistent", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Every payment finds its invoice." })).toBeVisible();
  await expect(page.locator(".network")).toContainText("Stellar Testnet");
  const hero = page.locator("main > section").first();
  expect(await hero.evaluate(element => getComputedStyle(element).backgroundImage)).toContain("gradient");
  for (const selector of [".hero-stage", ".marketing-cta", "footer.sl-dark"]) {
    expect(await page.locator(selector).evaluate(element => getComputedStyle(element).backgroundImage)).toContain("gradient");
  }
  await signIn(page);
  for (const selector of [".workspace-shell", ".workspace-sidebar", ".sl-metric-emphasis", ".sl-primary"]) {
    expect(await page.locator(selector).first().evaluate(element => getComputedStyle(element).backgroundImage)).toContain("gradient");
  }
  await expect(page.locator("header").getByText("Testnet", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Primary", exact: true }).getByText("Testnet", { exact: true })).toHaveCount(0);
  await page.goto("/settings");
  await expect(page.getByText("Stellar Testnet", { exact: true })).toBeVisible();
});

test("desktop navigation expands on hover or keyboard focus, pins and remembers preference", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await signIn(page);
  const rail = page.locator(".workspace-rail");
  const nav = page.getByRole("navigation", { name: "Primary", exact: true });
  const width = () => nav.evaluate((element) => Math.round(element.getBoundingClientRect().width));
  const mainX = await page.locator("#workspace-content").evaluate(element => element.getBoundingClientRect().left);
  await page.mouse.move(600, 500);
  await expect.poll(width).toBe(72);
  await nav.hover({ position: { x: 30, y: 180 } });
  await expect.poll(width).toBe(248);
  // Preview does not reflow the main content.
  expect(await page.locator("#workspace-content").evaluate(element => element.getBoundingClientRect().left)).toBe(mainX);
  await page.mouse.move(600, 500);
  await expect.poll(width).toBe(72);
  const invoiceLink = nav.getByRole("link", { name: "Invoices", exact: true });
  await invoiceLink.focus();
  await expect.poll(width).toBe(248);
  await page.keyboard.press("Escape");
  await expect.poll(width).toBe(72);
  await expect(page.locator("#workspace-content")).toBeFocused();
  const pin = nav.getByRole("button", { name: "Keep navigation expanded" });
  await pin.focus();
  await expect.poll(width).toBe(248);
  await page.keyboard.press("Enter");
  await expect(pin).toHaveAttribute("aria-pressed", "true");
  await expect(rail).toHaveAttribute("data-pinned", "true");
  await page.reload();
  await expect(rail).toHaveAttribute("data-pinned", "true");
  await expect.poll(width).toBe(248);
  await pin.click({ position: { x: 110, y: 22 } });
  await page.locator("#workspace-content").focus();
  await page.mouse.move(600, 500);
  await expect.poll(width).toBe(72);
  await invoiceLink.click();
  await expect(page).toHaveURL(/\/invoices$/);
});

test("mobile navigation hides on downward scroll, remains discoverable and respects open menus", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 600 });
  await signIn(page);
  const dock = page.locator("#mobile-primary-nav");
  const reveal = page.getByRole("button", { name: "Show navigation" });
  await expect(dock).toHaveAttribute("data-hidden", "false");
  await page.evaluate(() => window.scrollTo(0, 180));
  await expect(dock).toHaveAttribute("data-hidden", "true");
  await expect(reveal).toBeVisible();
  await expect(dock).toHaveAttribute("inert", "");
  await page.evaluate(() => window.scrollTo(0, 100));
  await expect(dock).toHaveAttribute("data-hidden", "false");
  await page.evaluate(() => window.scrollTo(0, 250));
  await expect(dock).toHaveAttribute("data-hidden", "true");
  await reveal.click();
  await expect(dock).toHaveAttribute("data-hidden", "false");
  await expect(dock.getByRole("link", { name: "Dashboard" })).toBeFocused();
  await dock.getByText("More", { exact: true }).click();
  await page.evaluate(() => window.scrollTo(0, 440));
  await expect(dock).toHaveAttribute("data-hidden", "false");
  await expect(dock.getByRole("link", { name: "Reports" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dock.getByRole("link", { name: "Reports" })).not.toBeVisible();
  await page.locator("#workspace-content").focus();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(dock).toHaveAttribute("data-hidden", "false");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await dock.evaluate(element => getComputedStyle(element).transitionDuration)).toBe("0s");
});

test("editorial landing uses local type, animated artwork, interactive trace and compact navigation", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Every payment finds its invoice." })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const fonts = await page.evaluate(() => [...document.fonts].filter(font => font.status === "loaded").map(font => font.family));
  expect(fonts).toContain("Sotto Grotesk");
  expect(fonts).toContain("Sotto Editorial");
  const trace = page.locator(".sl-trace");
  const group = page.getByRole("group", { name: "Explore payment stages" });
  await expect(trace).toHaveAttribute("data-scene", "invoice");
  await group.getByRole("button", { name: /Checkout/ }).click();
  await expect(trace).toHaveAttribute("data-scene", "checkout");
  await expect(group.getByRole("button", { name: /Checkout/ })).toHaveAttribute("aria-pressed", "true");
  await expect(trace.getByText("Awaiting ledger evidence")).toBeVisible();
  await group.getByRole("button", { name: /Ledger/ }).focus();
  await page.keyboard.press("Enter");
  await expect(trace).toHaveAttribute("data-scene", "ledger");
  await expect(trace.getByText("Reference matched")).toBeVisible();
  await expect(trace.getByText(/Demo only; no real funds/)).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.locator(".sl-public-nav")).toHaveAttribute("data-compact", "false");
  await page.evaluate(() => window.scrollTo(0, 360));
  await expect(page.locator(".sl-public-nav")).toHaveAttribute("data-compact", "true");
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.locator(".sl-public-nav")).toHaveAttribute("data-compact", "false");
  const artwork = page.locator(".sky-art").first();
  expect(await artwork.evaluate(element => getComputedStyle(element).animationName)).not.toBe("none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await artwork.evaluate(element => getComputedStyle(element).animationName)).toBe("none");
  await page.setViewportSize({ width: 360, height: 900 });
  await expect(group.getByRole("button", { name: /Invoice/ })).toBeVisible();
  await group.getByRole("button", { name: /Invoice/ }).click();
  await expect(trace).toHaveAttribute("data-scene", "invoice");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
