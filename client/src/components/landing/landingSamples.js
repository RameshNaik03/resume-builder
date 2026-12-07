// All the sample data on the landing page, in one place: the master resume, the three target
// jobs and their tailored versions, the ATS X-ray samples, the job sandbox presets and Rex's tips.
// Everything here is fictional: the person ("Your Name"), the employers (Ledgerly, Northwind
// Health) and the companies hiring (Pagemint, Fernway, Corvo Labs).
//
// The honesty rule (checked by landingSamples.test.mjs): a tailored version only reorders and
// rewords what the master resume says. It adds no number, skill, company, job title or result,
// and a skill the job asks for that the master doesn't show is never added: it's listed as a
// gap, for the reader to answer "I have this" or "Not yet".
//
// In tailored text, [[double brackets]] mark a keyword from the job (highlighted on the page).

import { PALETTES } from "../../templates/foundation/tokens";

// ---------- The master resume: the only source of facts ----------

export const MASTER = {
  name: "Your Name",
  headline: "Senior Frontend Engineer",
  contact: "you@example.com · Your city · github.com/you",
  summary: "Frontend engineer with 7 years of experience building fast, accessible web products in React and TypeScript, with a focus on web performance.",
  jobs: [
    {
      id: "ledgerly",
      title: "Senior Frontend Engineer",
      company: "Ledgerly",
      dates: "Mar 2022 – Present",
      bullets: {
        lead: "Led a team of 5 rebuilding the payments dashboard, used by 40,000 businesses",
        speed: "Cut largest contentful paint from 4.1s to 1.6s with code splitting",
        library: "Built a shared component library of 60+ UI components, used by 4 product teams",
      },
      order: ["lead", "speed", "library"],
    },
    {
      id: "northwind",
      title: "Frontend Engineer",
      company: "Northwind Health",
      dates: "Jun 2019 – Feb 2022",
      bullets: {
        booking: "Shipped online booking that grew self-service appointments from 20% to 65%",
        a11y: "Raised the portal's accessibility to WCAG 2.1 AA across 30 screens",
      },
      order: ["booking", "a11y"],
    },
  ],
  skills: ["React", "TypeScript", "Next.js", "GraphQL", "Node.js", "Jest", "Playwright", "Accessibility"],
};

// Every word the master resume says, in one string (what the checks compare against)
export const MASTER_TEXT = [
  MASTER.headline,
  MASTER.summary,
  ...MASTER.jobs.flatMap((job) => [job.title, job.company, job.dates, ...Object.values(job.bullets)]),
  ...MASTER.skills,
].join("\n");

// ---------- Skills ----------
// Each skill the page can talk about, with the words that mean it in a job description or a
// resume. The resume "shows" a skill when one of its terms is in the master text.
export const SKILLS = [
  { name: "React", terms: ["react"] },
  { name: "TypeScript", terms: ["typescript"] },
  { name: "GraphQL", terms: ["graphql"] },
  { name: "Next.js", terms: ["next.js"] },
  { name: "Node.js", terms: ["node.js"] },
  { name: "Jest", terms: ["jest"] },
  { name: "Playwright", terms: ["playwright"] },
  { name: "Accessibility", terms: ["accessibility", "accessible"] },
  { name: "WCAG", terms: ["wcag"] },
  { name: "Web performance", terms: ["web performance", "performance"] },
  { name: "Component library", terms: ["component library"] },
  { name: "Team leadership", terms: ["led a team", "team lead"] },
  { name: "Self-service", terms: ["self-service"] },
  { name: "Docker", terms: ["docker"] },
  { name: "Figma", terms: ["figma"] },
  { name: "PostgreSQL", terms: ["postgresql", "postgres"] },
  { name: "A/B testing", terms: ["a/b testing", "a/b test"] },
  { name: "Product analytics", terms: ["product analytics"] },
  { name: "CI/CD", terms: ["ci/cd"] },
  { name: "Design systems", terms: ["design system", "design systems"] },
  { name: "Kubernetes", terms: ["kubernetes"] },
  { name: "AWS", terms: ["aws"] },
  { name: "Python", terms: ["python"] },
];

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// A term as a whole word or phrase ("React" but not "Reactive"), any case
const termPattern = (term) => new RegExp(`(?<![\\w])${escape(term)}(?![\\w])`, "i");
export const mentions = (text, skill) => skill.terms.some((term) => termPattern(term).test(text));
export const skillNamed = (name) => SKILLS.find((skill) => skill.name === name);
// Whether the master resume shows a skill (the only test of "you have this")
export const resumeShows = (name) => mentions(MASTER_TEXT, skillNamed(name));

// Removes the [[keyword]] marks
export const plain = (text) => text.replace(/\[\[|\]\]/g, "");
// Splits marked text into parts: [{ text, keyword }]
export const keywordParts = (text) =>
  text
    .split(/(\[\[.*?\]\])/)
    .filter(Boolean)
    .map((part) => (part.startsWith("[[") ? { text: part.slice(2, -2), keyword: true } : { text: part, keyword: false }));

// ---------- Target jobs and their tailored versions ----------
//   summary  - the reworded summary
//   order    - each job's bullets, reordered (ids from MASTER)
//   rewrites - reworded bullets (by id); the rest keep their master wording, with keywords marked
//   keywords - master bullets left as they are but with job keywords to highlight (by id)
//   skills   - the master's skills, reordered (the job's first)
//   matched  - the job's skills the resume shows; gaps - the job's skills it doesn't
export const ROLES = [
  {
    id: "pagemint",
    company: "Pagemint",
    label: "Pagemint · Senior Frontend (Berlin)",
    summary: "Frontend engineer focused on [[web performance]] and [[accessibility]], with 7 years of experience building fast web products in [[React]] and [[TypeScript]].",
    order: { ledgerly: ["speed", "lead", "library"], northwind: ["a11y", "booking"] },
    rewrites: {
      speed: "Improved [[web performance]]: cut largest contentful paint from 4.1s to 1.6s with code splitting",
      a11y: "Raised the portal's [[accessibility]] to [[WCAG 2.1 AA]] across 30 screens",
    },
    skills: ["React", "TypeScript", "GraphQL", "Accessibility", "Next.js", "Node.js", "Jest", "Playwright"],
    highlightSkills: ["React", "TypeScript", "GraphQL", "Accessibility"],
    matched: ["React", "TypeScript", "GraphQL", "Web performance", "Accessibility"],
    gaps: ["Design systems", "Docker"],
    changes: [
      "The summary now leads with web performance and accessibility, both already in your resume",
      "Your page-speed result moved to the top of your latest job",
      "The WCAG 2.1 AA bullet moved up, because the job asks for accessibility",
      "Skills reordered so the job's skills come first",
    ],
  },
  {
    id: "fernway",
    company: "Fernway",
    label: "Fernway · Web Engineer (EU remote)",
    summary: "Frontend engineer with 7 years of experience building fast, accessible web products in [[React]] and TypeScript, using [[Next.js]], [[Jest]] and [[Playwright]].",
    order: { ledgerly: ["lead", "speed", "library"], northwind: ["booking", "a11y"] },
    rewrites: {
      booking: "Shipped online booking that grew [[self-service]] appointments from 20% to 65%",
    },
    skills: ["React", "Next.js", "Jest", "Playwright", "Node.js", "TypeScript", "GraphQL", "Accessibility"],
    highlightSkills: ["React", "Next.js", "Jest", "Playwright", "Node.js"],
    matched: ["React", "Next.js", "Playwright", "Node.js"],
    gaps: ["A/B testing", "Product analytics"],
    changes: [
      "The summary names Next.js, Jest and Playwright, all listed in your skills",
      "Your self-service booking result stays first: the job is about customer-facing features",
      "Skills reordered so the job's skills come first",
    ],
  },
  {
    id: "corvo",
    company: "Corvo Labs",
    label: "Corvo Labs · Product Engineer (Amsterdam)",
    summary: "Frontend engineer with 7 years of experience building fast, accessible web products in [[React]] and [[TypeScript]], who has [[led a team of 5]].",
    order: { ledgerly: ["lead", "library", "speed"], northwind: ["booking", "a11y"] },
    rewrites: {
      lead: "[[Led a team of 5]] rebuilding the payments dashboard, used by 40,000 businesses",
    },
    skills: ["TypeScript", "React", "Node.js", "Next.js", "GraphQL", "Jest", "Playwright", "Accessibility"],
    highlightSkills: ["TypeScript", "React", "Node.js"],
    matched: ["TypeScript", "React", "Node.js", "Team leadership"],
    gaps: ["PostgreSQL", "Docker"],
    changes: [
      "The summary mentions that you led a team of 5, from your Ledgerly bullet",
      "Your shared component library moved up, as the job values reusable work",
      "Skills reordered so the job's skills come first",
    ],
  },
];

// The resume as one of the views shows it: { summary, jobs: [{ ...job, bullets: [text] }],
// skills: [{ name, keyword }] }, with [[keyword]] marks only in the tailored view
export function resumeFor(roleId, tailored) {
  const role = tailored ? ROLES.find((entry) => entry.id === roleId) : null;
  return {
    summary: role ? role.summary : MASTER.summary,
    jobs: MASTER.jobs.map((job) => ({
      ...job,
      bullets: (role ? role.order[job.id] : job.order).map((id) => role?.rewrites[id] ?? job.bullets[id]),
    })),
    skills: (role ? role.skills : MASTER.skills).map((name) => ({ name, keyword: Boolean(role?.highlightSkills.includes(name)) })),
  };
}

// ---------- The match ----------
// The share of the job's skills the resume shows, counting gaps the reader confirmed.
// The confirmation only raises the %: the resume text never changes.
export const matchPercent = (matched, gaps, confirmed) => {
  const total = matched + gaps;
  return total ? Math.round(((matched + confirmed) / total) * 100) : 0;
};

// ---------- Templates ----------
// The workbench's template switcher: three real templates, drawn light (SampleResume.jsx) with
// their own palettes: Classic (navy, centred, caps headings over a rule), Modern Line (teal,
// left-aligned, a bar beside each heading), Elegant Serif (burgundy, centred, serif headings)
const palette = (id) => PALETTES.find((entry) => entry.id === id);
export const SAMPLE_TEMPLATES = [
  { id: "classic", label: "Classic", palette: palette("navy"), center: true },
  { id: "modern-line", label: "Modern Line", palette: palette("teal"), center: false },
  { id: "elegant-serif", label: "Elegant Serif", palette: palette("burgundy"), center: true, serif: true },
];

// ---------- ATS X-ray ----------
// What a text extractor gets from the same resume in two files. "warn" lines are out of place.
export const XRAY_SAMPLES = {
  word: {
    label: "Two-column Word CV",
    score: 58,
    caption: "Same resume, different file: the job titles end up at the top, headings break apart and bullets lose their job.",
    lines: [
      { text: "Senior Frontend Engineer Mar 2022 – Present", warn: true },
      { text: "Frontend Engineer Jun 2019 – Feb 2022", warn: true },
      { text: "YOUR NAME", warn: false },
      { text: "E X P E R I E N C E", warn: true },
      { text: "• Led a team of 5 rebuilding the payments dashboard", warn: false },
      { text: "• Cut largest contentful paint from 4.1s to 1.6s", warn: false },
      { text: "• Shipped online booking that grew self-service", warn: false },
      { text: "Ledgerly Northwind Health", warn: true },
      { text: "· · · ·", warn: true },
      { text: "S K I L L S React, TypeScript, Next.js, GraphQL", warn: true },
    ],
  },
  template: {
    label: "ResumeCraft template",
    score: 94,
    caption: "Exported from ResumeCraft: the name first, standard headings, and each job title right above its own bullets.",
    lines: [
      { text: "YOUR NAME", warn: false },
      { text: "Senior Frontend Engineer", warn: false },
      { text: "you@example.com | Your city", warn: false },
      { text: "EXPERIENCE", warn: false },
      { text: "Senior Frontend Engineer, Ledgerly  Mar 2022 – Present", warn: false },
      { text: "• Led a team of 5 rebuilding the payments dashboard", warn: false },
      { text: "• Cut largest contentful paint from 4.1s to 1.6s", warn: false },
      { text: "Frontend Engineer, Northwind Health  Jun 2019 – Feb 2022", warn: false },
      { text: "• Shipped online booking that grew self-service", warn: false },
      { text: "SKILLS  React, TypeScript, Next.js, GraphQL", warn: false },
    ],
  },
};

// ---------- The job sandbox ----------
export const PRESETS = [
  {
    id: "frontend",
    label: "Frontend engineer",
    text: "We are hiring a Senior Frontend Engineer to own our customer dashboard. You have strong experience with React, TypeScript and GraphQL, care about web performance and accessibility, and have worked with Docker in CI.",
  },
  {
    id: "design",
    label: "Design systems lead",
    text: "Design systems lead wanted. You will build our component library in React and TypeScript, partner with designers in Figma, meet WCAG accessibility standards and set up visual testing with Playwright.",
  },
  {
    id: "fullstack",
    label: "Full-stack product",
    text: "Product engineer, full stack. Build features end to end with React, Next.js and Node.js, store data in PostgreSQL, run A/B testing experiments and ship through CI/CD.",
  },
];

// The skills a job description asks for, split by whether the master resume shows them
export function analyzeJob(text) {
  const found = SKILLS.filter((skill) => mentions(text, skill));
  return {
    matched: found.filter((skill) => resumeShows(skill.name)).map((skill) => skill.name),
    missing: found.filter((skill) => !resumeShows(skill.name)).map((skill) => skill.name),
  };
}

export const wordCount = (text) => (text.trim() ? text.trim().split(/\s+/).length : 0);

// ---------- Rex, the helper ----------
export const REX_TIPS = [
  "Hi, I'm Rex! Pick a job above and press Tailored: your real experience gets reordered and reworded for it.",
  "Missing a skill the job wants? You're asked first. If you don't have it, it goes on your list to learn.",
  "Press ATS X-ray and drag the slider. A two-column CV loses its job titles!",
  "Paste any job description in the sandbox below to see how the resume matches.",
];
