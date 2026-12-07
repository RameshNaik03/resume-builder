import { test } from "node:test";
import assert from "node:assert/strict";
import { MASTER, MASTER_TEXT, PRESETS, ROLES, SKILLS, XRAY_SAMPLES, analyzeJob, keywordParts, matchPercent, mentions, plain, resumeFor, resumeShows, skillNamed } from "./landingSamples.js";

// The landing page's honesty rule: a tailored version only reorders and rewords what the master
// sample resume says. No new numbers, skills, companies, job titles or results.

const numbersIn = (text) => text.match(/\d+(?:\.\d+)?/g) ?? [];
const MASTER_NUMBERS = new Set(numbersIn(MASTER_TEXT));
// Capitalised words that don't start a sentence: names of companies, products, titles, skills
const properNounsIn = (text) =>
  text
    .split(/(?<=[.:!?])\s+/)
    .flatMap((sentence) => sentence.split(/\s+/).slice(1))
    .map((word) => word.replace(/^[^\w]+|[^\w.]+$|\.$/g, ""))
    .filter((word) => /[A-Z]/.test(word));
const masterWords = new Set(MASTER_TEXT.split(/[\s,:;()]+/).map((word) => word.replace(/\.$/, "").toLowerCase()));

// Every piece of tailored text the page can show: summaries and bullets
const tailoredTexts = ROLES.flatMap((role) => [
  { where: `${role.id} summary`, text: plain(role.summary) },
  ...Object.entries(role.rewrites).map(([id, text]) => ({ where: `${role.id} bullet ${id}`, text: plain(text) })),
]);

test("every tailored summary and bullet uses only numbers from the master resume", () => {
  for (const { where, text } of tailoredTexts) {
    for (const number of numbersIn(text)) assert.ok(MASTER_NUMBERS.has(number), `${where}: "${number}" isn't in the master resume`);
  }
});

test("every skill a tailored summary or bullet mentions is in the master resume", () => {
  for (const { where, text } of tailoredTexts) {
    for (const skill of SKILLS.filter((entry) => mentions(text, entry))) {
      assert.ok(resumeShows(skill.name), `${where} mentions ${skill.name}, which the master resume doesn't show`);
    }
  }
});

test("tailored text names no company, product or title the master resume doesn't", () => {
  for (const { where, text } of tailoredTexts) {
    for (const word of properNounsIn(text)) assert.ok(masterWords.has(word.toLowerCase()), `${where}: "${word}" isn't in the master resume`);
    for (const role of ROLES) assert.ok(!text.includes(role.company), `${where} names the hiring company ${role.company}`);
  }
});

test("a rewritten bullet keeps the master bullet's numbers, and only rewrites bullets that exist", () => {
  const bullets = Object.assign({}, ...MASTER.jobs.map((job) => job.bullets));
  for (const role of ROLES) {
    for (const [id, text] of Object.entries(role.rewrites)) {
      assert.ok(bullets[id], `${role.id} rewrites an unknown bullet "${id}"`);
      assert.deepEqual(numbersIn(plain(text)).sort(), numbersIn(bullets[id]).sort(), `${role.id} bullet ${id} changed its numbers`);
    }
  }
});

test("tailoring only reorders: the same bullets in each job, the same skills", () => {
  for (const role of ROLES) {
    for (const job of MASTER.jobs) assert.deepEqual([...role.order[job.id]].sort(), [...job.order].sort(), `${role.id}: ${job.id} bullets`);
    assert.deepEqual([...role.skills].sort(), [...MASTER.skills].sort(), `${role.id}: skills`);
    for (const name of role.highlightSkills) assert.ok(role.skills.includes(name), `${role.id} highlights ${name}, not in its skills`);
    const shown = resumeFor(role.id, true);
    assert.equal(shown.jobs.flatMap((job) => job.bullets).length, MASTER.jobs.flatMap((job) => job.order).length, `${role.id}: bullet count`);
  }
});

test("matched skills are shown in the master resume; gaps aren't, and are never added", () => {
  for (const role of ROLES) {
    for (const name of role.matched) assert.ok(skillNamed(name) && resumeShows(name), `${role.id}: matched ${name} without the resume showing it`);
    for (const name of role.gaps) {
      assert.ok(skillNamed(name), `${role.id}: unknown gap ${name}`);
      assert.ok(!resumeShows(name), `${role.id}: ${name} is a gap but the resume shows it`);
      const shown = resumeFor(role.id, true);
      const all = [shown.summary, ...shown.jobs.flatMap((job) => job.bullets), ...shown.skills.map((skill) => skill.name)].map(plain).join("\n");
      assert.ok(!mentions(all, skillNamed(name)), `${role.id}: the gap ${name} appears in the tailored resume`);
    }
  }
});

test("the master view has no keyword marks; the tailored view marks keywords", () => {
  const master = resumeFor("pagemint", false);
  assert.ok(![master.summary, ...master.jobs.flatMap((job) => job.bullets)].some((text) => text.includes("[[")));
  assert.ok(master.skills.every((skill) => !skill.keyword));
  const tailored = resumeFor("pagemint", true);
  assert.ok(keywordParts(tailored.summary).some((part) => part.keyword));
  assert.deepEqual(keywordParts("a [[b]] c"), [
    { text: "a ", keyword: false },
    { text: "b", keyword: true },
    { text: " c", keyword: false },
  ]);
});

test("the match %: confirmed gaps raise it, and the mockup's fit bands hold", () => {
  assert.equal(matchPercent(5, 2, 0), 71);
  assert.equal(matchPercent(5, 2, 1), 86);
  assert.equal(matchPercent(4, 2, 2), 100);
  assert.equal(matchPercent(0, 0, 0), 0);
});

test("the job sandbox: presets find skills, matched ones are in the resume and missing ones aren't", () => {
  for (const preset of PRESETS) {
    const { matched, missing } = analyzeJob(preset.text);
    assert.ok(matched.length > 0 && missing.length > 0, `${preset.id} finds both kinds`);
    for (const name of matched) assert.ok(resumeShows(name), `${preset.id}: ${name}`);
    for (const name of missing) assert.ok(!resumeShows(name), `${preset.id}: ${name}`);
  }
  assert.deepEqual(analyzeJob("Reactive programming in Pythonic style"), { matched: [], missing: [] }, "whole words only");
  assert.deepEqual(analyzeJob("React and Kubernetes"), { matched: ["React"], missing: ["Kubernetes"] });
});

test("the ATS X-ray samples only quote the master resume", () => {
  for (const sample of Object.values(XRAY_SAMPLES)) {
    for (const { text } of sample.lines) for (const number of numbersIn(text)) assert.ok(MASTER_NUMBERS.has(number), `X-ray "${text}"`);
  }
});
