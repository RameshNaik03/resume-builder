// Browser test of the landing page:
//   - the hero: the badge, headline, the two actions (Build my resume -> /register, Check my
//     resume -> the ATS checker), "Free to use", one sample resume; the glow and the match card
//     beside the sample are hidden from screen readers
//   - "How it works": three numbered steps (h3s in an ol, "Step 1"... for screen readers), each with a drawing hidden from screen
//     readers, between the hero and the features; 16 templates (the real count)
//   - "What it does": four feature cards (four across on a desktop, stacked on phones), the
//     "Ready to build yours?" band, the footer
//   - Rex: closed at first; opening shows one message with Build my resume (aria-expanded
//     follows); he bobs, but not with reduced motion
//   - on a phone: no sideways scrolling and the cards stacked
//
// Run: node --test e2e/landing.test.js (in server/; part of npm run test:e2e)
import { test } from "node:test";
import assert from "node:assert/strict";
import { APP, logIn, startStack } from "./helpers.js";

test("landing page", async (t) => {
  const { browser } = await startStack(t, "landing");
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  await logIn(page, null);
  await page.goto(`${APP}/`, { waitUntil: "networkidle0" });
  const text = (selector) => page.$eval(selector, (element) => element.innerText);
  const rexButton = '[data-testid="rex"] > button';

  await t.test("the hero: badge, headline, two actions, the sample resume and its match card", async () => {
    assert.match(await text("main"), /New · ATS checker and job tailoring/);
    assert.equal(await page.$eval("h1", (h1) => h1.textContent), "Build a resume that gets you the interview");
    assert.equal(await page.$eval("h1 em", (em) => em.textContent), "the interview");
    const actions = await page.$$eval("main a", (links) => links.map((a) => `${a.textContent.trim()} -> ${a.getAttribute("href")}`));
    assert.ok(actions.includes("Build my resume -> /register"), actions.join(", "));
    assert.ok(actions.includes("Check my resume -> /ats-checker"), actions.join(", "));
    assert.match(await text("main"), /Free to use · No credit card/);
    assert.equal((await page.$$('article[aria-label="Sample resume"]')).length, 1, "one sample resume");
    assert.match(await text('article[aria-label="Sample resume"]'), /Your Name[\s\S]*Ledgerly[\s\S]*Northwind Health/);
    // The glow and the "ATS match" / "Keywords found" cards are decoration, hidden from screen readers
    const hidden = await page.$$eval('main [aria-hidden="true"]', (elements) => elements.map((element) => element.textContent));
    assert.ok(hidden.some((content) => /ATS match\s*82%[\s\S]*Keywords found[\s\S]*Docker\?/.test(content)), "the match card is decoration");
    assert.ok(await page.$('main .hero-glow[aria-hidden="true"]'), "the glow is decoration");
  });

  await t.test("'How it works': three numbered steps with decorative drawings, after the hero", async () => {
    const section = 'section[aria-labelledby="how-it-works"]';
    assert.equal(await text(`${section} h2`), "How it works");
    assert.match(await text(section), /Three steps from a blank page to a resume you can send\./);
    assert.deepEqual(await page.$$eval(`${section} ol > li h3`, (headings) => headings.map((h3) => h3.textContent)), [
      "Pick a template and add your details",
      "Paste the job and check your match",
      "Download and apply",
    ]);
    // A number in a circle, read out as "Step 1"... (the word is for screen readers only)
    assert.deepEqual(await page.$$eval(`${section} ol > li > :not([aria-hidden]) > p:first-child`, (numbers) => numbers.map((p) => p.textContent)), ["Step 1", "Step 2", "Step 3"]);
    assert.deepEqual(await page.$$eval(`${section} ol > li .sr-only`, (words) => words.map((span) => span.textContent.trim())), ["Step", "Step", "Step"]);
    assert.match(await text(section), /Choose from 16 clean templates/);
    // Each drawing is hidden from screen readers, so its words aren't read out
    assert.equal(await page.$$eval(`${section} ol > li > [aria-hidden="true"]`, (drawings) => drawings.length), 3, "a decorative drawing per step");
    const label = await page.$eval(section, (element) => {
      const visible = [...element.querySelectorAll("*")].filter((node) => !node.closest('[aria-hidden="true"]') && node.children.length === 0);
      return visible.map((node) => node.textContent).join(" ");
    });
    assert.doesNotMatch(label, /ATS match|Docker|From your resume/, "the drawings' text is decoration only");
    // Order on the page: hero, then How it works, then What it does
    const order = await page.evaluate(() => ["h1", "#how-it-works", "#what-it-does", "#ready"].map((selector) => document.querySelector(selector).getBoundingClientRect().top));
    assert.deepEqual([...order].sort((a, b) => a - b), order, `in order: ${order}`);
    // Three across on a desktop
    const tops = await page.$$eval(`${section} ol > li`, (steps) => steps.map((step) => Math.round(step.getBoundingClientRect().top)));
    assert.equal(new Set(tops).size, 1, `side by side: ${tops}`);
  });

  await t.test("'What it does': four feature cards, the 'Ready to build yours?' band and the footer", async () => {
    const features = 'section[aria-labelledby="what-it-does"]';
    assert.equal(await text(`${features} h2`), "What it does");
    assert.match(await text(features), /Everything you need to apply with confidence, in one place\./);
    assert.deepEqual(await page.$$eval(`${features} li h3`, (headings) => headings.map((h3) => h3.textContent)), ["ATS-friendly templates", "Honest job tailoring", "ATS checker", "Cover letters"]);
    assert.equal(await page.$$eval(`${features} li > [aria-hidden="true"] svg`, (icons) => icons.length), 4, "a decorative icon per card");
    const tops = await page.$$eval(`${features} li`, (cards) => cards.map((card) => Math.round(card.getBoundingClientRect().top)));
    assert.equal(new Set(tops).size, 1, `four across: ${tops}`);
    const band = await text('section[aria-labelledby="ready"]');
    assert.match(band, /Ready to build yours\?/);
    assert.equal(await page.$eval('section[aria-labelledby="ready"] a', (a) => `${a.textContent.trim()} -> ${a.getAttribute("href")}`), "Build my resume -> /register");
    assert.match(await text("footer"), /ResumeCraft[\s\S]*Clear, honest resumes, ready to send\./);
    // Nothing from the earlier, busier version
    for (const gone of ['[data-testid="workbench"]', "#sandbox", 'input[type="range"]', "textarea"]) assert.equal(await page.$(gone), null, gone);
  });

  await t.test("Rex: closed at first, opens one message with Build my resume, closes again", async () => {
    assert.equal(await page.$("#rex-message"), null, "closed at first");
    assert.equal(await page.$eval(rexButton, (button) => button.getAttribute("aria-expanded")), "false");
    assert.equal(await page.$eval(rexButton, (button) => button.getAttribute("aria-label")), "Ask Rex, the resume helper");
    await page.click(rexButton);
    await page.waitForSelector("#rex-message");
    assert.equal(await page.$eval(rexButton, (button) => button.getAttribute("aria-expanded")), "true");
    assert.match(await text("#rex-message"), /Hi, I'm Rex!/);
    assert.equal(await page.$eval("#rex-message a", (a) => `${a.textContent.trim()} -> ${a.getAttribute("href")}`), "Build my resume -> /register");
    await page.click(rexButton);
    assert.equal(await page.$("#rex-message"), null, "closed again");
    assert.equal(await page.$eval(rexButton, (button) => button.getAttribute("aria-expanded")), "false");
  });

  await t.test("Rex bobs; with reduced motion nothing moves", async () => {
    const loops = await page.evaluate(() =>
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getTiming().iterations === Infinity)
        .map((animation) => Boolean(animation.effect.target?.closest('[data-testid="rex"]')))
    );
    assert.ok(loops.length === 1 && loops[0], `only Rex loops: ${loops}`);
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    await page.reload({ waitUntil: "networkidle0" });
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0, "no animation at all");
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
  });

  await t.test("on a phone: no sideways scrolling, the cards stacked", async () => {
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto(`${APP}/`, { waitUntil: "networkidle0" });
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 390);
    for (const list of ['section[aria-labelledby="how-it-works"] ol > li', 'section[aria-labelledby="what-it-does"] li']) {
      const boxes = await page.$$eval(list, (cards) => cards.map((card) => card.getBoundingClientRect()).map(({ left, right }) => ({ left: Math.round(left), right: Math.round(right) })));
      assert.equal(new Set(boxes.map((box) => box.left)).size, 1, `stacked: ${list}`);
      assert.ok(boxes.every((box) => box.right <= 390), `fits the screen: ${list}`);
    }
    // The drawings fit inside their cards
    const spill = await page.$$eval('section[aria-labelledby="how-it-works"] ol > li > [aria-hidden="true"]', (drawings) =>
      drawings.filter((drawing) => drawing.scrollWidth > drawing.clientWidth || drawing.scrollHeight > drawing.clientHeight).length
    );
    assert.equal(spill, 0, "no drawing overflows its card");
    await page.click(rexButton);
    await page.waitForSelector("#rex-message");
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 390, "Rex's message fits too");
  });
});
