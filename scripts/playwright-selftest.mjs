import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const PORT_CANDIDATES = [5300, 5301, 5302, 5303, 5304, 5305];

async function resolveBaseUrl() {
  for (const port of PORT_CANDIDATES) {
    const url = `http://127.0.0.1:${port}`;
    try {
      const r = await fetch(url);
      if (r.ok) return url;
    } catch {
      // Try next port
    }
  }
  // One last attempt: try to load anything open near 5300.
  for (let port = 5300; port <= 5350; port += 1) {
    const url = `http://127.0.0.1:${port}`;
    try {
      const r = await fetch(url);
      if (r.ok) return url;
    } catch {
      // no-op
    }
  }
  throw new Error(`Could not resolve running frontend base URL. Tried: ${PORT_CANDIDATES.join(", ")}`);
}

function fail(step, message) {
  throw new Error(`Step ${step} failed: ${message}`);
}

function makeLongText(minWords) {
  const sentence =
    "I will analyze the situation, plan steps in a clear order, and test ideas with small experiments. I will look for evidence, adjust based on what I learn, and keep improving the approach with reflection. ";
  const words = sentence.trim().split(/\s+/);
  const targetWords = Math.max(minWords, 50);
  const repeats = Math.ceil(targetWords / words.length) + 1;
  return new Array(repeats).fill(sentence).join("").trim();
}

async function ensureAuth(page) {
  if ((await page.getByRole("button", { name: "Get Started" }).count()) > 0) {
    await page.getByRole("button", { name: "Get Started" }).click();
    await page.waitForTimeout(400);
  }
  if ((await page.getByText(/Create account|Welcome back/).count()) === 0) return;

  const email = `pw_${Date.now()}@example.com`;
  const pass = "demo1234";

  if ((await page.getByRole("button", { name: "Need account? Signup" }).count()) > 0) {
    await page.getByRole("button", { name: "Need account? Signup" }).click();
  }

  const isSignupMode = (await page.getByLabel("Security question").count()) > 0;

  if (isSignupMode) {
    await page.getByLabel("Name").fill("Playwright User");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(pass);
    await page.getByLabel("Security question").fill("What is your favorite color?");
    await page.getByLabel("Security answer").fill("blue");
    await page.getByRole("button", { name: "Signup" }).click();
  } else {
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(pass);
    await page.getByRole("button", { name: "Login" }).click();
  }

  await page.waitForTimeout(2500);
}

async function waitAndFillPhase3(page) {
  const textarea = page.locator('textarea.textArea').first();
  await textarea.fill(makeLongText(55));
}

async function runDiscoveryToResults(page, { deadlineMs = 120000 } = {}) {
  const deadline = Date.now() + deadlineMs;
  while (Date.now() < deadline) {
    if ((await page.getByText("Career discovery results").count()) > 0) return true;

    if ((await page.getByText(/Create account|Welcome back/).count()) > 0) {
      await ensureAuth(page);
      continue;
    }

    if ((await page.locator(".phase1Grid").count()) > 0 || (await page.getByText(/Which of these careers excites you/i).count()) > 0) {
      await page.locator(".careerTile").first().click();
      const nextBtn = page.getByRole("button", { name: "Next" }).first();
      await nextBtn.waitFor({ state: "visible", timeout: 10000 });
      const nextHandle = await nextBtn.elementHandle();
      if (nextHandle) await page.waitForFunction((el) => el && !el.disabled, nextHandle);
      await nextBtn.click();
      await page.waitForTimeout(450);
      continue;
    }

    if ((await page.getByText("Deep interest questions").count()) > 0) {
      await page.locator(".pillRow button").first().click();
      const ta = page.locator('textarea.textArea').first();
      if ((await ta.count()) > 0) await ta.fill("I like building and improving through practice. I also enjoy sharing what I learn and asking for feedback.");
      const contBtn = page.getByRole("button", { name: "Continue" }).first();
      await contBtn.waitFor({ state: "visible", timeout: 10000 });
      const contHandle = await contBtn.elementHandle();
      if (contHandle) await page.waitForFunction((el) => el && !el.disabled, contHandle);
      await contBtn.click();
      await page.waitForTimeout(450);
      continue;
    }

    if ((await page.getByText("Scenario-based writing").count()) > 0) {
      await waitAndFillPhase3(page);
      const nextBtn = page.getByRole("button", { name: /Next scenario|Finish & See Results/ }).first();
      await nextBtn.waitFor({ state: "visible", timeout: 10000 });
      const nextHandle = await nextBtn.elementHandle();
      if (nextHandle) await page.waitForFunction((el) => el && !el.disabled, nextHandle);
      await nextBtn.click();
      await page.waitForTimeout(600);
      continue;
    }

    await page.waitForTimeout(500);
  }
  return false;
}

async function generateSystemTasks(page) {
  // From results dashboard.
  await page.getByRole("button", { name: "Generate system tasks" }).first().click();
  await page.locator("#careerTaskSetup").getByRole("button", { name: "Generate system tasks" }).click();
    await page.getByRole("button", { name: "Complete" }).first().waitFor({ timeout: 30000 });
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

  const uploadPath = path.join(process.cwd(), "scripts", "playwright-upload.pdf");
  fs.writeFileSync(uploadPath, "playwright-upload-content", "utf8");

  try {
    const baseUrl = await resolveBaseUrl();
    await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(4500);

    await ensureAuth(page);

    // If already past discovery, just ensure tasks screen is reachable.
    if ((await page.getByText("Career discovery results").count()) === 0 && (await page.getByRole("button", { name: /Tasks/ }).count()) > 0) {
      await page.getByRole("button", { name: /Tasks/ }).click();
    }

    const hasResults = (await page.getByText("Career discovery results").count()) > 0;
    if (!hasResults) {
      const ok = await runDiscoveryToResults(page);
      if (!ok) fail(2, "Career discovery did not reach results in time");
      results.push({ step: 2, status: "pass", note: "Career discovery results rendered." });
    } else {
      results.push({ step: 2, status: "pass", note: "Career discovery results already rendered." });
    }

    // Step 3: Generate system tasks
    await generateSystemTasks(page);
    results.push({ step: 3, status: "pass", note: "System tasks generated and mission unlocked." });

    // Step 4: Open drawer and verify Steps.
    await page.getByRole("button", { name: "Details" }).first().click();
    await page.waitForTimeout(400);
    const hasSteps = (await page.getByText("Steps").count()) > 0;
    if (!hasSteps) fail(4, "Task steps did not render in drawer");
    results.push({ step: 4, status: "pass", note: "Steps rendered." });

    // Step 5: Add link attachment.
    await page.locator(".attachmentActions input").first().fill("https://example.com/resource");
    await page.getByRole("button", { name: "Add Link" }).click();
    const hasAttachment = (await page.locator(".drawer a", { hasText: "https://example.com/resource" }).count()) > 0;
    if (!hasAttachment) fail(5, "Attachment link did not render");
    results.push({ step: 5, status: "pass", note: "Link attachment rendered." });

    // Step 6: Upload a real file.
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles(uploadPath);
    await page.waitForTimeout(1200);
    const hasFileAttachment = (await page.getByText("playwright-upload.pdf").count()) > 0;
    if (!hasFileAttachment) fail(6, "File upload attachment did not render");
    results.push({ step: 6, status: "pass", note: "File upload attachment rendered." });

    // Close drawer.
    await page.getByRole("button", { name: "Close" }).click();

    // Step 7: Mark the unlocked mission complete.
    const markBtn = page.getByRole("button", { name: "Complete" }).first();
    if ((await markBtn.count()) === 0) fail(7, "No mission found to mark complete");
    await markBtn.click();

    // Daily lock: next mission must remain locked until tomorrow.
    await page.getByText("Waiting for the next mission").waitFor({ timeout: 10000 });
    const completeBtnsAfter = await page.getByRole("button", { name: "Complete" }).count();
    if (completeBtnsAfter !== 0) fail(8, "Next mission unlocked too early (daily lock not enforced)");
    results.push({ step: 8, status: "pass", note: "Daily lock verified (next mission waits for tomorrow)." });

    // Step 9: Validate progress analytics updates.
    await page.getByRole("button", { name: /Dashboard/ }).click();
    await page.getByText(/Completed days are highlighted/).waitFor({ timeout: 10000 });
    await page.getByRole("button", { name: /Progress/ }).click();
    await page.waitForTimeout(900);
    await page.getByText(/Total missions:/).waitFor({ timeout: 10000 });
    await page.getByText(/Streak history.*last 7 days/i).waitFor({ timeout: 10000 });
    results.push({ step: 9, status: "pass", note: "Progress analytics rendered after completion." });

    // Step 10: Validate My Work contains completed + uploaded artifacts.
    await page.getByRole("button", { name: "My Work" }).click();
    await page.waitForTimeout(400);
    await page.getByText(/https:\/\/example\.com\/resource/).waitFor({ timeout: 10000 });
    await page.getByText(/playwright-upload\.pdf/).waitFor({ timeout: 10000 });

    await page.getByRole("button", { name: "Uploaded Files" }).click();
    await page.getByText(/playwright-upload\.pdf/).waitFor({ timeout: 10000 });
    results.push({ step: 10, status: "pass", note: "My Work shows completed + uploaded files." });

    await page.screenshot({ path: "playwright-selftest.png", fullPage: true });

    console.log(
      JSON.stringify(
        {
          status: "pass",
          baseUrl,
          results,
          consoleErrors: errors
        },
        null,
        2
      )
    );
  } catch (err) {
    await page.screenshot({ path: "playwright-selftest-failure.png", fullPage: true }).catch(() => {});
    console.log(
      JSON.stringify(
        {
          status: "fail",
          baseUrl: page.url(),
          error: String(err.message || err),
          partialResults: results,
          consoleErrors: errors
        },
        null,
        2
      )
    );
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

run();
