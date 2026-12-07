// Browser test of the landing page's interactive parts (all on the client, with sample data):
//   - the workbench: target job chips, the Master / Tailored / ATS X-ray views, the template
//     switch, the match chip, and "I have this" / "Not yet" (the % goes up; the resume text
//     never changes)
//   - the ATS X-ray: the sample toggle and the recruiter-vs-ATS slider
//   - the job sandbox: presets, typing a job description, and answering missing skills
//   - "Test it against a job" moves to the sandbox
//   - Rex: open on wide screens, Next tip, close and reopen; closed at first on phones
// Screenshots of a few states go to <temp>/resume-builder-e2e/landing.
//
// Run: node --test e2e/landing.test.js (in server/; part of npm run test:e2e)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { APP, OUT_DIR, logIn, startStack } from "./helpers.js";

const SHOTS = path.join(OUT_DIR, "landing");

test("landing page: workbench, X-ray, sandbox and Rex", async (t) => {
  const { browser } = await startStack(t, "landing");
  fs.mkdirSync(SHOTS, { recursive: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  await logIn(page, null);
  await page.goto(`${APP}/`, { waitUntil: "networkidle0" });

  const text = (selector) => page.$eval(selector, (element) => element.innerText);
  // Clicks the button whose visible text (or aria-label) is `label`, inside `scope`
  const click = (label, scope = "body") =>
    page.evaluate(
      (name, within) => {
        const button = [...document.querySelector(within).querySelectorAll("button, a")].find((element) => [element.innerText.trim(), element.textContent.trim(), element.getAttribute("aria-label")].includes(name));
        if (!button) throw new Error(`No button "${name}" in ${within}`);
        button.click();
      },
      label,
      scope
    );
  const pressed = (label, scope = "body") =>
    page.evaluate(
      (name, within) => [...document.querySelector(within).querySelectorAll("button")].find((element) => element.innerText.trim() === name)?.getAttribute("aria-pressed"),
      label,
      scope
    );
  const chip = () => text('[data-testid="match-chip"]');
  const resumeText = () => page.$eval('[data-testid="workbench"] article', (article) => article.innerText);
  const shot = (name) => page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: false });

  await t.test("the workbench starts on Pagemint, tailored, with keywords highlighted", async () => {
    assert.equal(await pressed("Pagemint · Senior Frontend (Berlin)"), "true");
    assert.equal(await pressed("Tailored"), "true");
    assert.equal(await chip(), "71% match · Good fit");
    assert.match(await text('[data-testid="workbench"]'), /What changed for Pagemint/);
    assert.ok((await page.$$('[data-testid="workbench"] article mark')).length > 3, "keywords highlighted");
  });

  await t.test("'I have this' raises the match; 'Not yet' marks it to learn; the resume never changes", async () => {
    const before = await resumeText();
    await click("I have this (Docker)");
    await page.waitForFunction(() => document.querySelector('[data-testid="match-chip"]').innerText === "86% match · Strong fit");
    assert.match(await page.$eval('[data-testid="role-gaps"] button[aria-pressed="true"]', (button) => button.innerText.trim()), /^I have this/);
    await click("Not yet (Design systems)");
    assert.match(await text('[data-testid="role-gaps"]'), /On your list to learn/);
    assert.equal(await chip(), "86% match · Strong fit", "Not yet doesn't change the %");
    assert.equal(await resumeText(), before, "the resume text is unchanged");
    assert.doesNotMatch(before, /Docker|Design systems/);
    await shot("tailored-answered");
    await click("I have this (Docker)"); // Pressing it again takes the answer back
    await page.waitForFunction(() => document.querySelector('[data-testid="match-chip"]').innerText === "71% match · Good fit");
  });

  await t.test("job chips switch the tailored version", async () => {
    await click("Fernway · Web Engineer (EU remote)");
    await page.waitForFunction(() => document.querySelector('[data-testid="workbench"]').innerText.includes("What changed for Fernway"));
    assert.equal(await pressed("Fernway · Web Engineer (EU remote)"), "true");
    assert.equal(await pressed("Pagemint · Senior Frontend (Berlin)"), "false");
    assert.equal(await chip(), "67% match · Good fit");
    assert.match(await text('[data-testid="role-gaps"]'), /A\/B testing/);
  });

  await t.test("the template switch restyles the sample resume", async () => {
    const accent = () => page.$eval('[data-testid="workbench"] article p:nth-of-type(1)', (element) => getComputedStyle(element).color);
    await click("Modern Line");
    assert.equal(await pressed("Modern Line"), "true");
    assert.equal(await pressed("Classic"), "false");
    assert.match(await page.$eval('[data-testid="workbench"] article', (article) => article.getAttribute("aria-label")), /Modern Line/);
    await click("Elegant Serif");
    assert.match(await page.$eval('[data-testid="workbench"] article', (article) => article.getAttribute("aria-label")), /Elegant Serif/);
    assert.ok(await accent());
    await click("Classic");
  });

  await t.test("the Master view: no highlights, no match chip, the only source of facts", async () => {
    await click("Master resume");
    assert.equal(await pressed("Master resume"), "true");
    assert.equal(await page.$('[data-testid="workbench"] article mark'), null);
    assert.equal(await page.$('[data-testid="match-chip"]'), null);
    assert.match(await text('[data-testid="workbench"]'), /Your master resume: the only source of facts/);
    // Picking a job from the master view shows its tailored version
    await click("Corvo Labs · Product Engineer (Amsterdam)");
    assert.equal(await pressed("Tailored"), "true");
    assert.match(await text('[data-testid="workbench"]'), /What changed for Corvo Labs/);
  });

  await t.test("ATS X-ray: the sample toggle and the slider", async () => {
    await click("ATS X-ray");
    await page.waitForSelector('[data-testid="xray-stage"]');
    assert.equal(await pressed("Two-column Word CV"), "true");
    assert.equal(await text('[data-testid="xray-score"]'), "58 / 100");
    assert.match(await text('[data-testid="xray-ats"]'), /E X P E R I E N C E/);
    await shot("xray-word");

    const edge = () => page.$eval('[data-testid="xray-ats"]', (element) => element.style.left);
    const slider = 'input[type="range"][aria-label="Compare the recruiter view with the ATS view"]';
    assert.equal(await edge(), "45%");
    await page.focus(slider);
    await page.keyboard.press("Home");
    assert.equal(await edge(), "0%", "all ATS");
    await page.keyboard.press("End");
    assert.equal(await edge(), "100%", "all recruiter");
    await page.keyboard.press("Home");

    await click("ResumeCraft template");
    assert.equal(await pressed("ResumeCraft template"), "true");
    assert.equal(await pressed("Two-column Word CV"), "false");
    assert.equal(await text('[data-testid="xray-score"]'), "94 / 100");
    assert.doesNotMatch(await text('[data-testid="xray-ats"]'), /E X P E R I E N C E/);
    await shot("xray-template");
  });

  await t.test("'Test it against a job' moves to the sandbox", async () => {
    await click("Test it against a job", "main");
    await page.waitForFunction(() => document.activeElement?.id === "sandbox-title");
    assert.equal(await page.$eval("textarea", (textarea) => textarea.labels[0].textContent.trim()), "Job description", "a labelled textarea");
  });

  await t.test("the job sandbox: presets, typing, and 'I have this'", async () => {
    const percent = () => text('[data-testid="sandbox-percent"]');
    const chips = (id) => page.$$eval(`[data-testid="${id}"] li`, (items) => items.map((item) => item.querySelector("strong")?.textContent ?? item.innerText.trim()));
    assert.equal(await percent(), "83%", "the first preset is loaded");

    await click("Full-stack product");
    assert.equal(await pressed("Full-stack product"), "true");
    assert.deepEqual(await chips("sandbox-matched"), ["React", "Next.js", "Node.js"]);
    assert.deepEqual(await chips("sandbox-missing"), ["PostgreSQL", "A/B testing", "CI/CD"]);
    assert.equal(await percent(), "50%");

    await page.$eval("textarea", (textarea) => {
      textarea.focus();
      textarea.select();
    });
    await page.keyboard.press("Backspace");
    assert.equal(await percent(), "–");
    assert.match(await text('[data-testid="sandbox-result"]'), /Type or paste a job description/);
    await page.type("textarea", "We need React and Kubernetes.");
    await page.waitForFunction(() => document.querySelector('[data-testid="sandbox-percent"]').innerText === "50%");
    await click("I have this (Kubernetes)");
    assert.equal(await percent(), "100%");
    await click("Not yet (Kubernetes)");
    assert.equal(await percent(), "50%");
    assert.match(await text('[data-testid="sandbox-missing"]'), /On your list to learn/);
  });

  await t.test("Rex: open on wide screens, Next tip, close and reopen", async () => {
    const tip = () => text('[data-testid="rex-tip"]');
    assert.ok(await page.$("#rex-bubble"), "open at first");
    const first = await tip();
    await click("Next tip", '[data-testid="rex"]');
    assert.notEqual(await tip(), first);
    await click("Close the helper");
    assert.equal(await page.$("#rex-bubble"), null, "closed");
    assert.equal(await page.$eval('[data-testid="rex"] > button', (button) => button.getAttribute("aria-expanded")), "false");
    await click("Ask Rex, the resume helper");
    assert.ok(await page.$("#rex-bubble"), "reopened");
    assert.equal(await page.$eval('[data-testid="rex"] > button', (button) => button.getAttribute("aria-label")), "Hide Rex, the resume helper");
  });

  await t.test("on a phone Rex starts closed, and the page doesn't scroll sideways", async () => {
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto(`${APP}/`, { waitUntil: "networkidle0" });
    assert.equal(await page.$("#rex-bubble"), null);
    await click("Ask Rex, the resume helper");
    assert.ok(await page.$("#rex-bubble"));
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 390);
    // Touch targets: the job chips and answer buttons are at least 44px tall on touch screens
    const heights = await page.$$eval('[data-testid="workbench"] button', (buttons) => buttons.map((button) => button.getBoundingClientRect().height));
    assert.ok(Math.min(...heights) >= 44, `smallest workbench button: ${Math.min(...heights)}px`);
    await click("Close the helper");
    await click("ATS X-ray");
    await page.$eval('[data-testid="xray-stage"]', (element) => element.scrollIntoView({ block: "center" }));
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 390, "the X-ray fits too");
    await shot("phone-xray");
  });
});
