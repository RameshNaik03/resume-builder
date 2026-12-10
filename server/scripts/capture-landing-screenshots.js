// Captures the landing page's screenshots of the real app (client/public/landing/*.webp):
//   editor.webp          - the editor with its live preview (the hero)
//   template-picker.webp - the template picker
//   match-report.webp    - a job match: the score, matched and missing skills, and the
//                          "I have this skill" form that comes before any skill is added
//   dashboard.webp       - the dashboard with three resumes
// Starts the browser tests' stack (e2e/helpers.js: a throwaway database, AI off, the dev server)
// with a demo account and the app's fictional gallery resume (Alexander Reed, example.com),
// so no real personal data ends up in the images. 1200px wide WebP, light mode.
//
// Run: node scripts/capture-landing-screenshots.js (in server/; needs MongoDB: npm run db:up)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { API, APP, logIn, sleep, startStack } from "../e2e/helpers.js";
import { JOB } from "../e2e/pageTour.js";
import galleryResume from "../../client/src/templates/galleryResume.js";

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../client/public/landing");
const WIDTH = 1200;
const QUALITY = 80;

// The gallery's sample resume as the API takes it (no photo, no made-up entry ids)
function sample(template, title) {
  const data = galleryResume(template, false);
  const { photoUrl, ...personalInfo } = data.personalInfo;
  void photoUrl;
  const withoutIds = (list) => (list ?? []).map((entry) => Object.fromEntries(Object.entries(entry).filter(([key]) => key !== "_id")));
  return { ...data, personalInfo, title, ...Object.fromEntries(["experience", "education", "projects", "additional"].map((key) => [key, withoutIds(data[key])])) };
}

fs.mkdirSync(OUT, { recursive: true });
const cleanups = [];
const { browser, api } = await startStack({ after: (fn) => cleanups.push(fn) }, "landingshots");
try {
  // The demo account
  const res = await fetch(`${API}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Alexander Reed", email: `demo${Date.now()}@example.com`, password: "demo-password-1" }),
  });
  const { token } = await res.json();
  const must = async (method, url, body) => {
    const r = await api(method, url, token, body);
    if (r.status >= 300) throw new Error(`${method} ${url} -> ${r.status}: ${r.body.message}`);
    return r.body;
  };
  // Three resumes (the most recently edited first on the dashboard)
  await must("POST", "/resumes", sample("sidebar-pro-teal", "Product engineer"));
  await must("POST", "/resumes", sample("modern-line-graphite", "Full-stack, short version"));
  const main = await must("POST", "/resumes", sample("classic-navy", "Frontend engineer"));

  const page = await browser.newPage();
  await page.setViewport({ width: WIDTH, height: 760, deviceScaleFactor: 1 });
  await logIn(page, token);
  await page.evaluate(() => localStorage.setItem("theme", "light"));
  const open = async (url) => {
    await page.goto(`${APP}${url}`, { waitUntil: "networkidle0" });
    await page.evaluate(() => document.fonts.ready);
    await sleep(1500); // Previews fit their page, thumbnails draw
  };
  const shoot = async (name, options = {}) => {
    const file = path.join(OUT, `${name}.webp`);
    await page.screenshot({ path: file, type: "webp", quality: QUALITY, ...options });
    console.log(file);
  };

  await open("/dashboard");
  await shoot("dashboard", { clip: { x: 0, y: 0, width: WIDTH, height: 610 } });

  await open(`/editor/${main._id}`);
  await shoot("editor");

  await page.$eval('button[aria-label="Templates"]', (button) => button.click());
  await sleep(3500); // The thumbnails render one by one
  await shoot("template-picker");

  // A job match, with the confirm form open for the first missing skill
  const { analysis } = await must("POST", "/jobs/analyze", { jobDescription: JOB });
  const tailored = await must("POST", "/jobs/tailor", { resumeId: main._id, job: { description: JOB, analysis }, options: { maxBulletsPerJob: 4 } });
  await page.setViewport({ width: WIDTH, height: 1500, deviceScaleFactor: 1 });
  await open(`/tailor/jobs/${tailored.jobId}`);
  await page.evaluate(() => [...document.querySelectorAll('[data-testid="missing-skills"] button')].find((b) => b.textContent.trim() === "I have this skill").click());
  await page.waitForSelector('form[aria-label^="Confirm"]');
  await sleep(500);
  // From the score row (the score, matched skills) to the end of the confirm form. Above it the
  // page notes that AI is off: true of this demo stack only, so it's left out
  const box = await page.evaluate(() => {
    const top = document.querySelector('section[aria-labelledby="matched-skills"]').getBoundingClientRect().top + window.scrollY - 12;
    const bottom = document.querySelector('form[aria-label^="Confirm"]').getBoundingClientRect().bottom + window.scrollY + 24;
    return { top: Math.floor(top), bottom: Math.ceil(bottom) };
  });
  await shoot("match-report", { clip: { x: 0, y: box.top, width: WIDTH, height: box.bottom - box.top } });
} finally {
  for (const fn of cleanups.reverse()) await fn();
}
