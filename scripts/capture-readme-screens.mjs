import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:5300";

async function run() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  await page.goto(BASE_URL, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: "docs/screenshots/01-loading-onboarding.png", fullPage: true });

  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Class 11" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "coding" }).click();
  await page.getByRole("button", { name: "design" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "job" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.locator('input[type="range"]').fill("90");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: /Finish & Generate Plan|Generating plan/ }).click();
  await page.waitForTimeout(2200);
  await page.screenshot({ path: "docs/screenshots/02-dashboard-today.png", fullPage: true });

  await page.getByRole("button", { name: "Weekly Plan" }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: "docs/screenshots/03-weekly-plan.png", fullPage: true });

  await page.getByRole("button", { name: "Roadmap" }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: "docs/screenshots/04-roadmap.png", fullPage: true });

  await page.getByRole("button", { name: "Progress" }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: "docs/screenshots/05-progress.png", fullPage: true });

  await browser.close();
  // eslint-disable-next-line no-console
  console.log("README screenshots captured");
}

run().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err.message || String(err));
  process.exit(1);
});
