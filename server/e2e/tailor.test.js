// Browser test of the "Tailor to a job" page (/tailor):
//   dashboard entry point -> paste a job and pick a resume -> check the analysis (move and remove
//   skills) -> the options (featured skills reordered, a project left out, a bullet limit, the
//   default title) -> tailoring progress -> the match report (how this version differs, ring,
//   breakdown, evidence on hover) ->
//   "I have this skill" (Skills + an edited bullet; a bullet that adds a number is refused;
//   Skills only) and "I don't have this" -> the match % goes up after each confirmation ->
//   "Review changes" -> saved jobs -> the resume card's entry point -> tailoring the same job
//   again (replace the existing version) -> deleting the whole application from its dashboard
//   card. The original never changes.
//
// Run: node --test e2e/tailor.test.js (in server/; part of npm run test:e2e)
import { test } from "node:test";
import assert from "node:assert/strict";
import { APP, logIn, startStack } from "./helpers.js";

const JD = `Senior Backend Engineer
Northbeam is hiring a Senior Backend Engineer to join our payments platform team in London.

What you'll do:
- Design and build reliable payment APIs in Go and Node.js
- Own event-driven services on Kafka from design review to on-call
- Improve the performance of our PostgreSQL databases

Requirements:
- 5+ years of backend engineering experience
- Strong experience with Node.js, PostgreSQL and Kafka
- Experience with Docker and Kubernetes in production
- Solid understanding of REST API design

Nice to have:
- Experience with Terraform or AWS
- Familiarity with GraphQL`;

const RESUME = {
  title: "Meera CV",
  template: "classic-navy",
  personalInfo: { fullName: "Meera Iyer", headline: "Backend Engineer", email: "meera@example.com" },
  summary: "<p>Backend engineer with 8 years of experience building APIs.</p>",
  experience: [
    { role: "Backend Engineer", company: "Harbour Health", startDate: "Jan 2018", endDate: "Present", bullets: ["Built the appointments API in Node.js", "Cut Postgres query times by 60%"] },
    { role: "Software Engineer", company: "Tessellate", startDate: "Jul 2015", endDate: "Dec 2017", bullets: ["Moved 14 services to Kafka consumers"] },
  ],
  skills: ["Node.js", "Redis"],
  projects: [{ name: "Queuebench", description: "Load-testing tool for message queues with Docker.", link: "" }],
};

test("Tailor to a job", async (t) => {
  const { browser, api, register } = await startStack(t, "tailor");
  const token = await register("tailor");
  const original = (await api("POST", "/resumes", token, RESUME)).body;
  const originalSnapshot = JSON.stringify((await api("GET", `/resumes/${original._id}`, token)).body);

  const page = await browser.newPage();
  await page.setViewport({ width: 1300, height: 1000 });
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
  const textOf = (selector) => page.$eval(selector, (el) => el.innerText);
  const score = () => page.$eval('[data-testid="match-score"]', (el) => Number(el.dataset.score));
  // The match's own scale (not the ATS score's)
  const fitLabel = (value) => (value >= 75 ? "Strong fit" : value >= 50 ? "Good fit" : "Stretch role");
  let jobUrl;

  await t.test("from the dashboard: paste a job, pick a resume, analyze", async () => {
    await page.goto(`${APP}/dashboard`, { waitUntil: "networkidle0" });
    await clickText("a", "Tailor to a job");
    await page.waitForSelector("#job-description");
    assert.match(await textOf('[data-testid="honest-note"]'), /We only use what's true in your resume\. Missing skills are listed so you can decide what to learn or mention\./);

    await page.type("#job-description", JD, { delay: 0 });
    await page.select("#base-resume", original._id);
    await clickText("button", "Analyze job");
    await page.waitForSelector('[data-testid="must-have"]', { timeout: 20000 });
    const must = await textOf('[data-testid="must-have"]');
    for (const skill of ["Node.js", "Kafka", "PostgreSQL", "Docker", "Kubernetes"]) assert.ok(must.includes(skill), `${skill} should be a must-have`);
    assert.match(await page.evaluate(() => document.body.innerText), /Northbeam/);
  });

  await t.test("check the analysis: move a skill and remove one", async () => {
    // A skill chip opens a small menu: move it to the other list, or remove it
    const chipAction = async (skill, action) => {
      await page.click(`button[aria-label="Change ${skill}"]`);
      await page.evaluate((label) => [...document.querySelectorAll('[role="menuitem"]')].find((item) => item.textContent.trim() === label).click(), action);
    };
    await chipAction("Docker", "Move to nice-to-have");
    await chipAction("REST APIs", "Remove");
    const must = await textOf('[data-testid="must-have"]');
    const nice = await textOf('[data-testid="nice-to-have"]');
    assert.ok(!must.includes("Docker") && nice.includes("Docker"), "Docker moved to nice-to-have");
    assert.ok(!must.includes("REST APIs") && !nice.includes("REST APIs"), "REST APIs removed");
    // No API key in the test stack: the page says so, and the strength choice is disabled
    assert.match(await textOf('[data-testid="ai-off-note"]'), /AI is off, so tailoring is limited to reordering and small fixes\./);
    await page.waitForSelector('[data-testid="tailor-options"]', { timeout: 10000 });
    assert.ok(await page.$eval('[data-testid="strength"] input[value="balanced"]', (el) => el.checked && el.matches(":disabled")), "Balanced is chosen, and disabled while AI is off");
  });

  await t.test("options: featured skills (reordered), a project left out, a bullet limit, the title", async () => {
    // The skills the resume shows; move PostgreSQL to the top with its arrow button
    const skills = () => page.$$eval('[data-testid="featured-skills"] li', (items) => items.map((li) => li.dataset.skill));
    assert.ok((await skills()).includes("Node.js") && (await skills()).includes("Kafka"), `featured skills: ${await skills()}`);
    while ((await skills())[0] !== "PostgreSQL") await page.click('button[aria-label="Move PostgreSQL up"]');
    await page.evaluate(() => [...document.querySelectorAll('[data-testid="project-options"] label')].find((label) => label.innerText.includes("Queuebench")).querySelector("input").click());
    await page.select("#max-bullets", "3");
    assert.match(await textOf('[data-testid="bullets-hidden-hint"]'), /always stay|Hides \d+ bullet/);
    assert.equal(await page.$eval("#tailor-title", (el) => el.value), "Senior Backend Engineer – Northbeam", "the default title");
  });

  await t.test("tailor: progress, then the match report", async () => {
    await clickText("button", "Tailor my resume");
    await page.waitForFunction(() => location.pathname.startsWith("/tailor/jobs/"), { timeout: 30000 });
    jobUrl = page.url();
    await page.waitForSelector('[data-testid="match-score"]');
    assert.ok((await score()) > 0 && (await score()) < 100);
    // The report's notes are one alert: the most important first, the rest behind "Show N more notes"
    const notes = () => page.$$eval('[data-testid="report-notes"] [data-testid]', (items) => items.map((item) => item.dataset.testid).filter((id) => id !== "rewrites-dropped"));
    assert.equal((await notes()).length, 1, `one note shows at first: ${await notes()}`);
    assert.notEqual((await notes())[0], "honest-note", "a warning comes before the honesty note");
    await page.evaluate(() => [...document.querySelectorAll('[data-testid="report-notes"] button')].find((button) => /^Show \d+ more notes?$/.test(button.textContent.trim())).click());
    const all = await notes();
    assert.ok(all.length >= 2 && all.at(-1) === "honest-note", `all notes after expanding, the honesty note last: ${all}`);
    if (all.includes("nearly-identical")) assert.equal(all[0], "nearly-identical", "a nearly identical copy is the first note");
    assert.match(await textOf('[data-testid="ai-off-note"]'), /AI is off/, "the report says it was tailored without AI");
    assert.match(await textOf('[data-testid="honest-note"]'), /We only use what's true in your resume/);
    const differences = await textOf('[data-testid="differences"]');
    assert.match(differences, /How this version differs/);
    assert.match(differences, /Projects left out\s*1/, `the excluded project is counted: ${differences}`);
    const ring = await textOf('[data-testid="match-score"]');
    assert.ok(ring.includes(fitLabel(await score())), `the ring should say "${fitLabel(await score())}": ${ring}`);
    assert.ok(!/match$|Partial|Weak/m.test(ring.replace("% match", "")), "no ATS-style labels");
    // The match's own scale (the accent, or neutral for a stretch role), not the ATS red/orange/green
    const stroke = await page.$eval('[data-testid="match-score"] circle:last-of-type', (el) => el.getAttribute("class"));
    assert.match(stroke, /^stroke-(accent|fg-subtle)$/);
    assert.doesNotMatch(stroke, /stroke-(success|warning|danger)/);
    assert.match(await textOf('[data-testid="breakdown"]'), /Must-haves\s*3 of 4/); // Node.js, Kafka, PostgreSQL of 4 (Docker moved, REST APIs removed)

    // The evidence quote shows on keyboard focus and on hover. Waited for rather than read at once:
    // on a slow machine the report is still settling (the ring counting up, fonts), so a single
    // hover can land before the chip has stopped moving. Tailwind applies hover styles only in
    // @media (hover: hover), which headless Chrome on a Linux CI runner may not match (no mouse):
    // there only the focus path can be checked.
    const tooltip = () => page.$eval("#evidence-Kafka", (el) => ({ visible: getComputedStyle(el).display !== "none", text: el.innerText }));
    const tooltipShows = () => page.waitForFunction(() => getComputedStyle(document.getElementById("evidence-Kafka")).display !== "none", { timeout: 1000 }).then(() => true, () => false);
    await page.focus('[data-skill="Kafka"]');
    assert.ok(await tooltipShows(), `shown on focus: ${JSON.stringify(await tooltip())}`);
    assert.match((await tooltip()).text, /Moved 14 services to Kafka consumers/);
    await page.$eval('[data-skill="Kafka"]', (el) => el.blur());
    const canHover = await page.evaluate(() => matchMedia("(hover: hover)").matches);
    console.log(`evidence tooltip: this browser ${canHover ? "has" : "has no"} hover-capable pointer`);
    if (canHover) {
      let hovered = false;
      for (let attempt = 0; attempt < 5 && !hovered; attempt++) {
        await page.mouse.move(0, 0);
        await page.hover('[data-skill="Kafka"]');
        hovered = await tooltipShows();
      }
      assert.ok(hovered, `shown on hover: ${JSON.stringify(await tooltip())}`);
    }
  });

  await t.test("I have this skill: Skills + an edited bullet, and the % goes up", async () => {
    const before = await score();
    await page.evaluate(() => [...document.querySelectorAll('[data-testid="missing-skills"] li[data-skill="Kubernetes"] button')].find((b) => b.textContent === "I have this skill").click());
    await page.waitForSelector("#where-kubernetes");
    const harbour = await page.$eval("#where-kubernetes", (select) => [...select.options].find((option) => option.textContent === "Backend Engineer at Harbour Health").value);
    await page.select("#where-kubernetes", harbour);
    await page.type("#note-kubernetes", "ran our services on Kubernetes in production");
    await page.click('input[name="placement-kubernetes"][value="bullet"]');
    // The draft follows the note; edit it
    assert.equal(await page.$eval("#bullet-kubernetes", (el) => el.value), "Ran our services on Kubernetes in production");
    await page.click("#bullet-kubernetes", { count: 3 });
    await page.type("#bullet-kubernetes", "Ran the team's services on Kubernetes in production");
    await clickText("button", "Add it");
    await page.waitForFunction((value) => Number(document.querySelector('[data-testid="match-score"]').dataset.score) > value, { timeout: 10000 }, before);
    assert.ok((await textOf('[data-testid="matched-skills"]')).includes("Kubernetes"));

    const copy = (await api("GET", `/resumes/${(await api("GET", `/jobs/${jobUrl.split("/").pop()}`, token)).body.tailoredResumeId}`, token)).body;
    assert.ok(copy.skills.includes("Kubernetes"));
    assert.ok(copy.experience.find((job) => job.company === "Harbour Health").bullets.includes("Ran the team's services on Kubernetes in production"));
  });

  await t.test("a bullet that adds a number is refused; Skills only works", async () => {
    await page.evaluate(() => [...document.querySelectorAll('[data-testid="missing-skills"] li[data-skill="GraphQL"] button')].find((b) => b.textContent === "I have this skill").click());
    await page.waitForSelector("#where-graphql");
    await page.select("#where-graphql", "project:Queuebench");
    await page.type("#note-graphql", "Queuebench has a GraphQL API for its results");
    await page.click('input[name="placement-graphql"][value="bullet"]');
    await page.click("#bullet-graphql", { count: 3 });
    await page.type("#bullet-graphql", "Built a GraphQL API used by 500 teams");
    await clickText("button", "Add it");
    await page.waitForSelector('form[aria-label="Confirm GraphQL"] [role="alert"]', { timeout: 10000 });
    assert.match(await textOf('form[aria-label="Confirm GraphQL"] [role="alert"]'), /isn't in your note or resume/);

    const before = await score();
    await page.click('input[name="placement-graphql"][value="skills"]');
    await clickText("button", "Add it");
    await page.waitForFunction((value) => Number(document.querySelector('[data-testid="match-score"]').dataset.score) > value, { timeout: 10000 }, before);
  });

  await t.test("I don't have this: remembered, nothing added", async () => {
    await page.evaluate(() => [...document.querySelectorAll('[data-testid="missing-skills"] li[data-skill="AWS"] button')].find((b) => b.textContent === "I don't have this").click());
    await page.waitForFunction(() => document.querySelector('[data-testid="missing-skills"] li[data-skill="AWS"]').innerText.includes("You don't have this yet"));
    await page.reload({ waitUntil: "networkidle0" });
    assert.ok((await textOf('[data-testid="missing-skills"] li[data-skill="AWS"]')).includes("You don't have this yet"), "kept after a reload");
  });

  await t.test("Review changes opens the review screen", async () => {
    await clickText("a", "Review changes");
    await page.waitForFunction(() => location.pathname.startsWith("/ats/review/"), { timeout: 10000 });
    await page.waitForFunction(() => document.body.innerText.includes("Original"), { timeout: 20000 });
  });

  await t.test("saved jobs list, and the resume card's entry point", async () => {
    await page.goto(`${APP}/tailor`, { waitUntil: "networkidle0" });
    const saved = await textOf('[data-testid="saved-jobs"]');
    assert.match(saved, /Senior Backend Engineer/);
    assert.match(saved, /Northbeam/);
    const listed = saved.match(/(\d+)% · (Strong fit|Good fit|Stretch role)/);
    assert.ok(listed && listed[2] === fitLabel(Number(listed[1])), `the saved job shows its % and fit label: ${saved}`);

    await page.goto(`${APP}/dashboard`, { waitUntil: "networkidle0" });
    await page.click(`button[aria-label="Actions for ${RESUME.title}"]`);
    await page.evaluate(() => [...document.querySelectorAll('[role="menuitem"]')].find((item) => item.textContent.trim() === "Tailor to a job").click());
    await page.waitForSelector("#base-resume");
    assert.equal(await page.$eval("#base-resume", (el) => el.value), original._id, "the card's resume is preselected");
  });

  await t.test("the tailored copy: PostgreSQL leads Skills, the project is left out", async () => {
    const [job] = (await api("GET", "/jobs", token)).body;
    const copy = (await api("GET", `/resumes/${job.tailoredResumeId}`, token)).body;
    assert.equal(copy.skills[0], "PostgreSQL", copy.skills.join());
    assert.ok(!copy.projects.some((project) => project.name === "Queuebench"), "Queuebench left out");
  });

  await t.test("tailoring the same resume for the same job again offers to replace it", async () => {
    const before = (await api("GET", "/jobs", token)).body.length;
    await page.goto(`${APP}/tailor?resume=${original._id}`, { waitUntil: "networkidle0" });
    await page.select("#saved-job", jobUrl.split("/").pop());
    await page.waitForSelector('[data-testid="tailor-options"]', { timeout: 10000 });
    await clickText("button", "Tailor my resume");
    await page.waitForSelector("#version-choice-title");
    await page.evaluate(() => [...document.querySelectorAll("button")].find((button) => button.innerText.startsWith("Replace the existing version")).click());
    await page.waitForFunction(() => location.pathname.startsWith("/tailor/jobs/") && document.querySelector('[data-testid="match-score"]'), { timeout: 30000 });
    assert.equal((await api("GET", "/jobs", token)).body.length, before, "no duplicate application");
  });

  await t.test("delete the whole application from its dashboard card", async () => {
    await page.goto(`${APP}/dashboard`, { waitUntil: "networkidle0" });
    await page.click('[data-testid="application-card"] button[aria-label^="Actions for"]');
    await page.evaluate(() => [...document.querySelectorAll('[role="menuitem"]')].find((item) => item.textContent.trim() === "Delete").click());
    await page.waitForFunction(() => document.querySelector('[role="dialog"]')?.innerText.includes("Delete this application?"));
    await page.evaluate(() => [...document.querySelectorAll("button")].find((button) => button.innerText.startsWith("Delete the whole application")).click());
    await page.waitForFunction(() => !document.querySelector('[data-testid="application-card"]'), { timeout: 10000 });
    assert.equal((await api("GET", "/jobs", token)).body.length, 0, "the job is gone");
  });

  await t.test("the original resume never changed", async () => {
    assert.equal(JSON.stringify((await api("GET", `/resumes/${original._id}`, token)).body), originalSnapshot);
  });
});
