// Browser test against the production build (vite build + vite preview), not the dev server.
// Chunk splitting, minification and tree shaking only happen in the build, so a page can work in
// `npm run dev` and crash once deployed (e.g. two chunks importing each other, so one runs
// before the other has set up what it exports). This walks the main flows on the built app:
//   upload -> "Edit with a matching template" -> "Use this" -> the editor; reloading the editor
//   directly; bold text in the summary (Tiptap), saved; the template picker, and switching
//   template. The error boundary logs a crash with console.error, so any console error fails it.
//
// Run: node --test e2e/production-build.test.js (in server/; part of npm run test:e2e)
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { APP, logIn, startStack } from "./helpers.js";

const fixture = (name) => fileURLToPath(new URL(`../tests/fixtures/design/${name}`, import.meta.url));

test("The production build: upload, match, editor, rich text and templates", async (t) => {
  const { browser, api, register } = await startStack(t, "production-build", { production: true });
  const token = await register("prod");
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 1000 });

  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => message.type() === "error" && errors.push(`console: ${message.text()}`));
  await logIn(page, token);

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
  // Resolves with the body of the next successful save of this resume that matches `check`
  const bodyOf = async (res) => JSON.parse((await res.request().fetchPostData()) ?? "{}");
  const savedWith = (check) =>
    page
      .waitForResponse(
        async (res) => res.request().method() === "PUT" && res.url().endsWith(`/resumes/${resume._id}`) && res.ok() && check(await bodyOf(res)),
        { timeout: 15000 }
      )
      .then(bodyOf);
  // The editor has drawn: its toolbar and the live preview, not the error boundary
  const editorReady = async () => {
    await page.waitForSelector('[data-testid="editor-toolbar"]', { timeout: 20000 });
    await page.waitForSelector('input[aria-label="Resume title"]', { timeout: 20000 });
    assert.doesNotMatch(await page.evaluate(() => document.body.innerText), /Something went wrong|This page couldn't be loaded/);
  };
  let resume;

  await t.test("it really is the built app", async () => {
    await page.goto(`${APP}/dashboard`, { waitUntil: "networkidle0" });
    const scripts = await page.$$eval("script[src]", (tags) => tags.map((tag) => tag.getAttribute("src")));
    assert.ok(scripts.some((src) => /\/assets\/index-[\w-]+\.js$/.test(src)), `hashed bundle, not /src/main.jsx: ${scripts}`);
  });

  await t.test("upload -> match -> editor", async () => {
    await clickText("button", "Upload");
    const input = await page.waitForSelector('[role="dialog"] input[type=file]');
    await input.uploadFile(fixture("serif-centered.pdf"));
    await page.waitForSelector('[data-testid="edit-with-template"]', { timeout: 30000 });
    resume = (await api("GET", "/resumes", token)).body.find((item) => item.original?.fileName === "serif-centered.pdf");
    assert.ok(resume, "the resume was imported");

    await page.click('[data-testid="edit-with-template"]');
    await page.waitForSelector('[data-testid="matched-template"]', { timeout: 20000 });
    await clickText('[data-testid="matched-design"] button', "Use this");
    await page.waitForFunction((id) => location.pathname === `/editor/${id}`, { timeout: 15000 }, resume._id);
    await editorReady();
    assert.equal((await api("GET", `/resumes/${resume._id}`, token)).body.template, "elegant-serif-burgundy");
  });

  await t.test("the editor opens on a fresh load too", async () => {
    await page.goto(`${APP}/editor/${resume._id}`, { waitUntil: "networkidle0" });
    await editorReady();
  });

  await t.test("rich text in the summary: typing and bold are saved", async () => {
    await clickText("section > button h2", "Summary");
    const summary = '[role="textbox"][aria-label="Professional summary"]';
    await page.waitForSelector(summary, { timeout: 10000 });
    const saved = savedWith((body) => /<strong>Bold claim<\/strong>/.test(body.summary ?? ""));
    await page.click(summary);
    await page.keyboard.down("Control");
    await page.keyboard.press("KeyA");
    await page.keyboard.up("Control");
    await page.keyboard.type("Built for production. ");
    await page.click('button[aria-label="Bold"]');
    await page.keyboard.type("Bold claim");
    await page.waitForSelector('button[aria-label="Bold"][aria-pressed="true"]');

    const body = await saved;
    assert.match(body.summary, /Built for production\. <strong>Bold claim<\/strong>/);
    assert.match((await api("GET", `/resumes/${resume._id}`, token)).body.summary, /<strong>Bold claim<\/strong>/);
  });

  await t.test("the template picker opens and switches template", async () => {
    await page.click('button[aria-label="Templates"]');
    await page.waitForFunction(() => document.querySelector('[role="dialog"] h2')?.textContent.trim() === "Choose a template", { timeout: 10000 });
    await page.waitForSelector('button[aria-label^="Use Classic in "]', { timeout: 15000 });
    const saved = savedWith((body) => (body.template ?? "").startsWith("classic-"));
    await page.click('button[aria-label^="Use Classic in "]');
    await saved;
    assert.match((await api("GET", `/resumes/${resume._id}`, token)).body.template, /^classic-/);
    await editorReady();
  });

  await t.test("no page or console errors", () => {
    assert.deepEqual(errors, []);
  });
});
