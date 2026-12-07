// Browser test of the landing page:
//   - the hero: tags, headline, the two actions (Build my resume -> /register, Check my resume
//     -> the ATS checker), "Free to use", one sample resume with decorative shapes hidden
//     from screen readers
//   - three feature cards (stacked on phones), the "Ready to build yours?" band, the footer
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

  await t.test("the hero: tags, headline, two actions, the sample resume", async () => {
    assert.deepEqual(await page.$$eval('ul[aria-label="What ResumeCraft does"] li', (items) => items.map((item) => item.textContent)), ["Resume builder", "ATS checker", "Job tailoring"]);
    assert.equal(await page.$eval("h1 em", (em) => em.textContent), "clear, honest");
    const actions = await page.$$eval("main a", (links) => links.map((a) => `${a.textContent.trim()} -> ${a.getAttribute("href")}`));
    assert.ok(actions.includes("Build my resume -> /register"), actions.join(", "));
    assert.ok(actions.includes("Check my resume -> /ats-checker"), actions.join(", "));
    assert.match(await text("main"), /Free to use\. No credit card\./);
    assert.equal((await page.$$('article[aria-label="Sample resume"]')).length, 1, "one sample resume");
    assert.match(await text('article[aria-label="Sample resume"]'), /Your Name[\s\S]*Ledgerly[\s\S]*Northwind Health/);
    assert.equal(await page.$$eval(':has(> article[aria-label="Sample resume"]) > [aria-hidden="true"]', (elements) => elements.length), 2, "two decorative shapes, hidden from screen readers");
  });

  await t.test("three feature cards, the 'Ready to build yours?' band and the footer", async () => {
    assert.deepEqual(await page.$$eval('section[aria-label="Features"] h2', (headings) => headings.map((h2) => h2.textContent)), ["ATS-friendly templates", "Honest job tailoring", "ATS checker"]);
    assert.equal(await page.$$eval('section[aria-label="Features"] li > [aria-hidden="true"] svg', (icons) => icons.length), 3, "a decorative icon per card");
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
    const lefts = await page.$$eval('section[aria-label="Features"] li', (cards) => cards.map((card) => Math.round(card.getBoundingClientRect().left)));
    assert.equal(new Set(lefts).size, 1, `stacked: ${lefts}`);
    await page.click(rexButton);
    await page.waitForSelector("#rex-message");
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 390, "Rex's message fits too");
  });
});
