/**
 * Browser-level smoke test for the public booking flow.
 *
 * Drives a real Chromium through: landing page → /book → pick a service →
 * "First available" → pick a time slot → fill the details form → review →
 * confirm → confirmation screen. Also loads every dashboard page and fails
 * on any page error or console error.
 *
 * Usage: node scripts/smoke-booking.mjs  (expects `npm run start` on :3000;
 * set CHROMIUM_PATH if Chromium is not on the default path)
 */
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const executablePath =
  process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium";

const errors = [];

function track(page, label) {
  page.on("pageerror", (error) => errors.push(`[${label}] pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(`[${label}] console.error: ${message.text()}`);
    }
  });
}

const browser = await chromium.launch({ executablePath });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
track(page, "main");

async function expectVisible(selector, description) {
  await page.waitForSelector(selector, { timeout: 15_000 }).catch(() => {
    throw new Error(`Missing: ${description} (${selector})`);
  });
  console.log(`  ✓ ${description}`);
}

// ── Public site ─────────────────────────────────────────────────────────────
console.log("Landing page");
await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
await expectVisible("text=Hair that feels like", "hero headline");
await expectVisible("text=Meet the artists", "stylist showcase");

console.log("Booking flow");
await page.goto(`${BASE}/book`, { waitUntil: "networkidle" });
await expectVisible("text=What can we do for you?", "service step");

// 1. Pick the Blowout service (short — plenty of slots)
await page.click("button:has-text('Blowout')");
await expectVisible("text=Who would you like to see?", "stylist step");

// 2. First available
await page.click("button:has-text('First available')");
await expectVisible("text=Pick a date & time", "time step");

// 3. Pick the first day that has openings (today may be closed), then a slot
await page.waitForTimeout(500);
const dayButton = page.locator("button:not([disabled])", { hasText: /\d+ slots/ }).first();
await dayButton.waitFor({ timeout: 15_000 });
await dayButton.click();
const slotButton = page
  .locator("button", { hasText: /^\d{1,2}:\d{2} (AM|PM)$/ })
  .first();
await slotButton.waitFor({ timeout: 15_000 });
await slotButton.click();
await page.click("button:has-text('Continue')");
await expectVisible("text=Tell us about you", "details step");

// 4. Details form
await page.fill("input[autocomplete='given-name']", "Playwright");
await page.fill("input[autocomplete='family-name']", "Smoke");
await page.fill("input[autocomplete='email']", "playwright.smoke@example.com");
await page.fill("input[autocomplete='tel']", "(516) 555-0199");
await page.click("text=Send me appointment confirmations");
await page.click("button:has-text('Review appointment')");
await expectVisible("text=Everything look right?", "review step");

// 5. Confirm
await page.click("button:has-text('Confirm appointment')");
await expectVisible("text=You’re booked!", "confirmation screen");
await expectVisible("text=Powered by Salon727", "powered-by footer");

// ── Dashboard: new booking must appear + every page must load ──────────────
console.log("Dashboard");
await page.goto(`${BASE}/dashboard/appointments`, { waitUntil: "networkidle" });
await expectVisible("text=Playwright Smoke", "new booking visible to staff");

for (const route of [
  "/dashboard",
  "/dashboard/calendar",
  "/dashboard/clients",
  "/dashboard/stylists",
  "/dashboard/services",
  "/dashboard/inventory",
  "/dashboard/analytics",
  "/dashboard/settings",
]) {
  await page.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
  await page.waitForSelector("h1", { timeout: 15_000 });
  console.log(`  ✓ ${route}`);
}

await browser.close();

if (errors.length > 0) {
  console.error("\nBrowser errors detected:");
  for (const error of errors) console.error(`  ✗ ${error}`);
  process.exit(1);
}
console.log("\nSmoke test passed — booking flow works end to end.");
