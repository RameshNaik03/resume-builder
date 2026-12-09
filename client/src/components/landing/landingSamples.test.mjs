import { test } from "node:test";
import assert from "node:assert/strict";
import { FICTIONAL_EMPLOYERS, SAMPLE_RESUME, STEPS, TEMPLATE_COUNT } from "./landingSamples.js";
import { LAYOUTS } from "../../templates/registry.js";

// The landing page's sample resume must be honest and fictional: the summary claims nothing the
// resume doesn't show, and only the fictional employers are named.

const allText = [
  SAMPLE_RESUME.name,
  SAMPLE_RESUME.headline,
  SAMPLE_RESUME.contact,
  SAMPLE_RESUME.summary,
  ...SAMPLE_RESUME.jobs.flatMap((job) => [job.title, job.company, job.dates, ...job.bullets]),
  ...SAMPLE_RESUME.skills,
].join("\n");

// Skills the summary could claim, and the words that mean them
const SKILL_TERMS = {
  React: ["react"],
  TypeScript: ["typescript"],
  "Next.js": ["next.js"],
  GraphQL: ["graphql"],
  "Node.js": ["node.js"],
  Accessibility: ["accessible", "accessibility"],
  Docker: ["docker"],
  Kubernetes: ["kubernetes"],
  Python: ["python"],
  AWS: ["aws"],
  Figma: ["figma"],
  PostgreSQL: ["postgresql", "postgres"],
};
const mentions = (text, terms) => terms.some((term) => new RegExp(`(?<![\\w])${term.replace(/[.]/g, "\\.")}(?![\\w])`, "i").test(text));

test("the summary claims only skills the resume lists", () => {
  for (const [skill, terms] of Object.entries(SKILL_TERMS)) {
    if (mentions(SAMPLE_RESUME.summary, terms)) assert.ok(SAMPLE_RESUME.skills.includes(skill), `the summary claims ${skill}, which isn't in Skills`);
  }
});

test("only the fictional employers are named", () => {
  assert.deepEqual(
    SAMPLE_RESUME.jobs.map((job) => job.company),
    FICTIONAL_EMPLOYERS
  );
  assert.doesNotMatch(allText, /Google|Amazon|Meta|Microsoft|Apple|Stripe|Netflix|Workday|Taleo|Greenhouse|iCIMS/, "no real company or ATS vendor");
});

test("'How it works' gives the real number of templates", () => {
  assert.equal(TEMPLATE_COUNT, LAYOUTS.length);
  assert.equal(TEMPLATE_COUNT, 16, "the picker offers 16 templates (update the landing copy if this changes)");
  assert.match(STEPS[0].text, new RegExp(`^Choose from ${LAYOUTS.length} clean templates`));
});

test("'How it works' has three steps in order", () => {
  assert.deepEqual(
    STEPS.map((step) => step.title),
    ["Pick a template and add your details", "Paste the job and check your match", "Download and apply"]
  );
});

test("the person is a placeholder, not a real name or address", () => {
  assert.equal(SAMPLE_RESUME.name, "Your Name");
  assert.match(SAMPLE_RESUME.contact, /you@example\.com/);
});
