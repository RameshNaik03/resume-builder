// Browser test of the landing page:
//   - the header: the two-tone wordmark, links to "How it works" and "Why I built it" (they jump
//     to the sections), Log in and Sign up
//   - the hero: the headline, the two actions (Build my resume, it's free -> /register, Check an
//     existing resume -> the ATS checker) and the editor screenshot (loaded at once, the others
//     lazily), with a handwritten note
//   - the fact strip, with the template picker's real numbers
//   - "How it works": three numbered steps (h3s in an ol), each with a screenshot and alt text,
//     alternating sides on a desktop
//   - "Why I built this" with its links, the closing row and the footer; no Rex any more
//   - on a phone: no sideways scrolling, every row stacked, text before its screenshot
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
  const links = (selector) => page.$$eval(selector, (elements) => elements.map((a) => `${a.textContent.trim()} -> ${a.getAttribute("href")}`));

  await t.test("the header: wordmark, section links, Log in and Sign up", async () => {
    assert.equal(await page.$eval("header a", (a) => a.textContent), "ResumeCraft");
    assert.deepEqual(await links('header nav[aria-label="On this page"] a'), ["How it works -> #how-it-works", "Why I built it -> #why"]);
    const bar = await links("header a");
    assert.ok(bar.includes("Log in -> /login") && bar.includes("Sign up -> /register"), bar.join(", "));
    await page.click('header a[href="#why"]');
    // It's near the end of the page, so the page scrolls as far as it can: the section is on screen
    await page.waitForFunction(() => {
      const { top, bottom } = document.getElementById("why").getBoundingClientRect();
      return location.hash === "#why" && scrollY > 0 && top >= 0 && bottom <= innerHeight;
    });
    await page.evaluate(() => window.scrollTo(0, 0));
  });

  await t.test("the hero: headline, two actions, the editor screenshot", async () => {
    assert.match(await text("main"), /Free resume builder · ATS checker · job tailoring/);
    assert.equal(await page.$eval("h1", (h1) => h1.textContent), "Write your resume once. Tailor it for every job, honestly.");
    assert.equal(await page.$$eval("h1 svg[aria-hidden='true']", (svgs) => svgs.length), 1, "the hand-drawn underline is decoration");
    const actions = await links("main a");
    assert.ok(actions.includes("Build my resume, it's free -> /register"), actions.join(", "));
    assert.ok(actions.includes("Check an existing resume → -> /ats-checker"), actions.join(", "));
    const hero = await page.$eval("main figure img", (img) => ({ src: img.getAttribute("src"), alt: img.alt, loading: img.getAttribute("loading"), loaded: img.complete && img.naturalWidth > 0 }));
    assert.deepEqual({ ...hero, alt: undefined }, { src: "/landing/editor.webp", alt: undefined, loading: null, loaded: true }, "the hero image loads at once");
    assert.match(hero.alt, /editor.*live preview/i);
    assert.match(await text("main figure"), /live preview as you type/);
  });

  await t.test("the fact strip has the template picker's numbers", async () => {
    assert.deepEqual(await page.$$eval('ul[aria-label="ResumeCraft in short"] li', (items) => items.map((li) => li.textContent.trim())), [
      "16 layouts × 6 colour palettes",
      "PDF export that ATS software reads in order",
      "Cover letters from the same details",
      "Free, no credit card",
    ]);
  });

  await t.test("'How it works': three steps with screenshots, alternating sides", async () => {
    const section = "section#how-it-works";
    assert.equal(await text(`${section} h2`), "How it works");
    assert.match(await text(section), /Three steps, from a blank page to a PDF you can send\./);
    assert.deepEqual(await page.$$eval(`${section} ol > li h3`, (headings) => headings.map((h3) => h3.textContent)), [
      "Pick a template and fill in your details",
      "Paste the job and check your match",
      "Download the PDF and apply",
    ]);
    assert.match(await text(section), /If a skill is missing, it asks you before adding it\./);
    assert.match(await text(section), /it asks first, always/);
    // The big numbers are decoration (the list is numbered for screen readers)
    assert.deepEqual(await page.$$eval(`${section} ol > li p[aria-hidden="true"]`, (numbers) => numbers.map((p) => p.textContent)), ["01", "02", "03"]);
    const images = await page.$$eval(`${section} img`, (imgs) => imgs.map((img) => ({ src: img.getAttribute("src"), loading: img.getAttribute("loading"), alt: img.alt.length > 30 })));
    assert.deepEqual(images, [
      { src: "/landing/template-picker.webp", loading: "lazy", alt: true },
      { src: "/landing/match-report.webp", loading: "lazy", alt: true },
      { src: "/landing/dashboard.webp", loading: "lazy", alt: true },
    ]);
    // Text left in rows 1 and 3, right in row 2
    const sides = await page.$$eval(`${section} ol > li`, (rows) => rows.map((row) => (row.querySelector("h3").getBoundingClientRect().left < row.querySelector("img").getBoundingClientRect().left ? "text-left" : "text-right")));
    assert.deepEqual(sides, ["text-left", "text-right", "text-left"]);
  });

  await t.test("'Why I built this', the closing row and the footer; no Rex", async () => {
    assert.equal(await text("section#why h2"), "Why I built this");
    assert.match(await text("section#why"), /I'm Ramesh, a software developer in Berlin\.[\s\S]*Designed, built and deployed solo/);
    assert.deepEqual(await links("section#why a"), [
      "GitHub -> https://github.com/RameshNaik03",
      "LinkedIn -> https://linkedin.com/in/ramesh-naik-142946280",
      "Source code -> https://github.com/RameshNaik03/resume-builder",
    ]);
    assert.equal(await text('section[aria-labelledby="next-application"] h2'), "Your next application starts here.");
    assert.deepEqual(await links('section[aria-labelledby="next-application"] a'), ["Build my resume, it's free -> /register"]);
    const footer = await text("footer");
    assert.match(footer, /© \d{4} ResumeCraft · made in Berlin by Ramesh Naik Pathlavath/);
    assert.match(footer, /Clear, honest resumes, ready to send\./);
    // In order: hero, facts, How it works, Why, the closing row
    const order = await page.evaluate(() => ["h1", 'ul[aria-label="ResumeCraft in short"]', "#how-it-works", "#why", "#next-application"].map((selector) => document.querySelector(selector).getBoundingClientRect().top));
    assert.deepEqual([...order].sort((a, b) => a - b), order, `in order: ${order}`);
    assert.equal(await page.$('[data-testid="rex"]'), null, "Rex is gone");
    assert.equal(await page.evaluate(() => document.getAnimations().filter((animation) => animation.effect?.getTiming().iterations === Infinity).length), 0, "nothing loops");
  });

  await t.test("on a phone: no sideways scrolling, rows stacked with the text first", async () => {
    await page.setViewport({ width: 375, height: 812, isMobile: true, hasTouch: true });
    await page.goto(`${APP}/`, { waitUntil: "networkidle0" });
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 375);
    const rows = await page.$$eval("section#how-it-works ol > li", (items) =>
      items.map((row) => {
        const [heading, image] = [row.querySelector("h3"), row.querySelector("img")].map((element) => element.getBoundingClientRect());
        return heading.bottom <= image.top && image.right <= 375;
      })
    );
    assert.deepEqual(rows, [true, true, true], "each screenshot below its text, inside the screen");
    assert.ok(await page.$eval('header a[href="/register"]', (a) => a.getBoundingClientRect().right <= 375), "Sign up fits in the bar");
  });
});
