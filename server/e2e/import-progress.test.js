// Browser test of importing with a slow local AI (a stand-in for Ollama that takes a minute):
//   the dialog lists the steps (Reading file, Extracting text, Understanding sections with AI)
//   with the time so far; "Use quick import instead" stops the AI step and the rule-based parser
//   finishes at once; the dialog and the editor's import banner say AI was skipped. A second
//   import is left alone: after AI_IMPORT_TIMEOUT_MS the rule-based parser takes over, and the
//   banner says the AI took too long.
//
// Run: node --test e2e/import-progress.test.js (in server/; part of npm run test:e2e)
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { APP, logIn, startStack } from "./helpers.js";
import { startFakeOllama } from "../tests/helpers/fakeOllama.js";

const fixture = (name) => fileURLToPath(new URL(`../tests/fixtures/design/${name}`, import.meta.url));
const IMPORT_LIMIT_MS = 8000;

test("Importing with a slow AI: progress steps, quick import, and the import time limit", async (t) => {
  const ollama = await startFakeOllama(() => ({ delayMs: 60_000, answer: {} }));
  t.after(() => ollama.close());
  const { browser, api, register } = await startStack(t, "import_progress", {
    env: { AI_PROVIDERS: "ollama", OLLAMA_URL: ollama.url, OLLAMA_MODEL: "qwen2.5:7b", OLLAMA_TIMEOUT_MS: "600000", AI_IMPORT_TIMEOUT_MS: String(IMPORT_LIMIT_MS) },
  });
  const token = await register("progress");
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 1000 });
  await logIn(page, token);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));

  const textOf = (selector) => page.$eval(selector, (el) => el.innerText);
  const clickText = (selector, text) =>
    page.evaluate(
      (sel, value) => {
        const element = [...document.querySelectorAll(sel)].find((el) => el.textContent.trim() === value);
        if (!element) throw new Error(`No ${sel} with text "${value}"`);
        element.click();
      },
      selector,
      text
    );
  const startUpload = async (name) => {
    await page.goto(`${APP}/dashboard`, { waitUntil: "networkidle0" });
    await clickText("button", "Upload");
    const input = await page.waitForSelector('[role="dialog"] input[type=file]');
    await input.uploadFile(fixture(name));
  };
  const waitForOriginal = () => page.waitForFunction(() => document.querySelector('[role="dialog"] h2')?.textContent.trim() === "Your original", { timeout: 30000 });

  await t.test("the steps and the time so far, then Use quick import instead", async () => {
    await startUpload("serif-centered.pdf");
    await page.waitForSelector('[data-testid="import-progress"][data-step="ai"]', { timeout: 20000 });
    const progress = await textOf('[data-testid="import-progress"]');
    assert.match(progress, /Importing your resume/);
    assert.match(progress, /serif-centered\.pdf/);
    for (const step of ["Reading file", "Extracting text", "Understanding sections with AI", "Saving"]) assert.match(progress, new RegExp(step), step);
    assert.match(progress, /Understanding sections with AI\s*\(in progress\)/);
    assert.match(progress, /Extracting text\s*\(done\)/);
    assert.match(await textOf('[data-testid="import-elapsed"]'), /^Elapsed \d+:\d\d$/);
    await page.waitForFunction(() => document.querySelector('[data-testid="import-elapsed"]')?.textContent !== "Elapsed 0:00", { timeout: 5000 });

    const started = Date.now();
    await page.click('[data-testid="quick-import"]');
    await waitForOriginal();
    assert.ok(Date.now() - started < 8000, `quick import finished at once (${Date.now() - started} ms), without waiting for the AI`);
    assert.match(await textOf('[data-testid="import-ai-note"]'), /You chose quick import, so AI was skipped/);
    assert.equal(ollama.dropped, 1, "the AI request was stopped, not left running");

    const resumes = (await api("GET", "/resumes", token)).body;
    assert.equal(resumes.length, 1, "imported once");
    assert.ok(resumes[0].personalInfo?.fullName || resumes[0].experience?.length, "the rule-based parser read it");

    // The editor's import banner says so too
    await page.click('[data-testid="edit-with-template"]');
    await page.waitForSelector('[data-testid="matched-design"]', { timeout: 20000 });
    await clickText('[data-testid="matched-design"] button', "Use this");
    await page.waitForFunction(() => location.pathname.startsWith("/editor/"), { timeout: 15000 });
    await page.waitForSelector('[data-testid="import-ai-note"]', { timeout: 10000 });
    assert.match(await textOf('[data-testid="import-ai-note"]'), /quick import, so AI was skipped.*review each section/);
  });

  await t.test("left alone: the import's time limit, then the rule-based parser, and the banner says why", async () => {
    await startUpload("left-sans.pdf");
    await page.waitForSelector('[data-testid="import-progress"][data-step="ai"]', { timeout: 20000 });
    const started = Date.now();
    await waitForOriginal();
    const waited = Date.now() - started;
    assert.ok(waited >= IMPORT_LIMIT_MS - 1500 && waited < IMPORT_LIMIT_MS + 15000, `fell back after about ${IMPORT_LIMIT_MS / 1000} s (${waited} ms), not Ollama's 10 minutes`);
    assert.match(await textOf('[data-testid="import-ai-note"]'), /took longer than 8 seconds .*rule-based parser\. Please review each section carefully\./);
    assert.equal((await api("GET", "/resumes", token)).body.length, 2);
  });

  assert.deepEqual(errors, [], "no page errors");
});
