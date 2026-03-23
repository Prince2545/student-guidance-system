import { chromium } from "playwright";

const BASE_URL = "http://127.0.0.1:5300";

function fail(step, message) {
  throw new Error(`Step ${step} failed: ${message}`);
}

async function run() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(String(e)));

  const results = [];

  try {
    await page.goto(BASE_URL, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(2500);

    // Step 1: loading transition should pass to onboarding.
    const hasWelcome = await page.getByText("Welcome").count();
    if (!hasWelcome) fail(1, "Onboarding did not appear after loading");
    results.push({ step: 1, status: "pass", note: "Loading -> onboarding transition visible" });

    // Step 2-6 onboarding flow
    await page.getByRole("button", { name: "Continue" }).click(); // step 2
    await page.getByRole("button", { name: "Class 11" }).click();
    await page.getByRole("button", { name: "Continue" }).click(); // step 3

    await page.getByRole("button", { name: "coding" }).click();
    await page.getByRole("button", { name: "design" }).click();
    await page.getByRole("button", { name: "Continue" }).click(); // step 4

    await page.getByRole("button", { name: "job" }).click();
    await page.getByRole("button", { name: "Continue" }).click(); // step 5

    const slider = page.locator('input[type="range"]');
    await slider.fill("90");
    await page.getByRole("button", { name: "Continue" }).click(); // step 6

    await page.getByRole("button", { name: /Finish & Generate Plan|Generating plan/ }).click();
    await page.waitForTimeout(2200);

    const hasToday = await page.getByText("Today", { exact: true }).count();
    if (!hasToday) fail(3, "Dashboard did not load after onboarding completion");
    results.push({ step: 2, status: "pass", note: "Onboarding completed and dashboard loaded" });

    // Step 4: Today tasks render
    const taskCheckboxes = page.locator(".taskCheck");
    const taskCount = await taskCheckboxes.count();
    if (taskCount < 1) fail(4, "No tasks rendered in Today view");
    results.push({ step: 4, status: "pass", note: `Today tasks rendered (${taskCount})` });

    // Step 5: toggle task and validate progress changed
    const completedBefore = await page.locator(".kpi .box .v").nth(1).innerText();
    const progressBefore = await page.locator(".kpi .box .v").nth(2).innerText();
    await taskCheckboxes.nth(0).click();
    await page.waitForTimeout(1200);
    const completedAfter = await page.locator(".kpi .box .v").nth(1).innerText();
    const progressAfter = await page.locator(".kpi .box .v").nth(2).innerText();
    if (progressBefore === progressAfter && completedBefore === completedAfter) {
      fail(5, `Task toggle had no visible effect (completed ${completedBefore}, progress ${progressBefore})`);
    }
    results.push({
      step: 5,
      status: "pass",
      note: `Task interaction updated completed ${completedBefore} -> ${completedAfter}, progress ${progressBefore} -> ${progressAfter}`
    });

    // Step 6: Week tab
    await page.getByRole("button", { name: "Weekly Plan" }).click();
    await page.waitForTimeout(300);
    const weekCardCount = await page.locator(".boxCard").count();
    if (weekCardCount < 1) fail(6, "Week schedule cards not rendered");
    results.push({ step: 6, status: "pass", note: `Week view rendered (${weekCardCount} cards)` });

    // Step 7: Roadmap tab
    await page.getByRole("button", { name: "Roadmap" }).click();
    await page.waitForTimeout(300);
    const roadmapSections = await page.getByText(/1 Week|1 Month|3 Months/).count();
    if (roadmapSections < 3) fail(7, "Roadmap sections missing");
    results.push({ step: 7, status: "pass", note: "Roadmap sections rendered" });

    // Step 8: Progress tab
    await page.getByRole("button", { name: "Progress" }).click();
    await page.waitForTimeout(300);
    const hasCompletionRate = await page.getByText("Completion rate").count();
    const hasRecent = await page.getByText("Recent days").count();
    if (!hasCompletionRate || !hasRecent) fail(8, "Progress metrics/history missing");
    results.push({ step: 8, status: "pass", note: "Progress metrics and history rendered" });

    // Screenshot for record
    await page.screenshot({ path: "playwright-selftest.png", fullPage: true });

    const out = {
      status: "pass",
      baseUrl: BASE_URL,
      results,
      consoleErrors: errors
    };

    // eslint-disable-next-line no-console
    console.log(JSON.stringify(out, null, 2));
  } catch (err) {
    await page.screenshot({ path: "playwright-selftest-failure.png", fullPage: true }).catch(() => {});
    const out = {
      status: "fail",
      baseUrl: BASE_URL,
      error: String(err.message || err),
      partialResults: results,
      consoleErrors: errors
    };
    // eslint-disable-next-line no-console
    console.log(JSON.stringify(out, null, 2));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

run();
