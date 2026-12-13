import { PALETTES } from "../../templates/foundation/tokens";
import { LAYOUTS } from "../../templates/registry";

// The landing page's text that depends on the app itself, in one place: the fact strip and
// "How it works". The numbers come from the template registry, so the page can't drift from
// what the template picker offers (landingSamples.test.mjs checks it). The screenshots are in
// client/public/landing (made by server/scripts/capture-landing-screenshots.js).

// The template picker: one card per layout, each in every palette
export const TEMPLATE_COUNT = LAYOUTS.length;
export const PALETTE_COUNT = PALETTES.length;

// The fact strip below the hero
const TEMPLATES_FACT = `${TEMPLATE_COUNT} layouts × ${PALETTE_COUNT} colour palettes`;
export const FACTS = [TEMPLATES_FACT, "PDF export that ATS software reads in order", "Cover letters from the same details", "Free, no credit card"];

// The panel beside the log in and sign up forms: three short facts, the first one the fact
// strip's (so the numbers follow the template registry here too), the others what "How it
// works" shows
export const ENTRY_FACTS = [TEMPLATES_FACT, "ATS check against any job description", "Never adds a skill without asking"];

// "How it works": three steps, each describing something the app really does, with its
// screenshot (width × height of the file, so the page doesn't jump while it loads)
export const STEPS = [
  {
    id: "build",
    title: "Pick a template and fill in your details",
    text: `Choose from ${TEMPLATE_COUNT} clean layouts, each in ${PALETTE_COUNT} colour palettes, and fill in a simple form. Your resume updates live as you type.`,
    image: { src: "/landing/template-picker.webp", width: 1200, height: 760, alt: "The template picker in the editor: Basic, Advanced and Premium tabs, and resume previews in the Classic, Modern Line and Soft Header layouts." },
  },
  {
    id: "match",
    title: "Paste the job and check your match",
    text: "Paste a job description to see your match score, the skills your resume already shows and the ones the job asks for that it doesn't. Tailoring rewords your real experience for that job.",
    emphasis: "If a skill is missing, it asks you before adding it.",
    note: "it asks first, always",
    image: { src: "/landing/match-report.webp", width: 1200, height: 716, alt: "A job match: a 67% match score, eight skills the resume shows, and for the missing skill HTML a form asking where you used it before anything is added." },
  },
  {
    id: "download",
    title: "Download the PDF and apply",
    text: "Get a clean PDF that recruiters and ATS software both read correctly. Keep a version for every job on your dashboard.",
    image: { src: "/landing/dashboard.webp", width: 1200, height: 610, alt: "The dashboard with three resumes: Frontend engineer, Full-stack short version and Product engineer, each with a preview." },
  },
];

// The hero's screenshot
export const HERO_IMAGE = {
  src: "/landing/editor.webp",
  width: 1200,
  height: 760,
  alt: "The ResumeCraft editor: the form with personal details on the left, and the live preview of the resume on the right.",
};

// "Why I built this"
export const AUTHOR = {
  initials: "RN",
  paragraphs: [
    "I'm Ramesh, a software developer in Berlin. After finishing my master's, I started applying for jobs across Germany and realised I was rewriting my CV for almost every role, without knowing whether ATS software could even read it. The tools I tried were either expensive or happy to add skills I didn't have, so I built my own: honest tailoring, clean templates and a clear match score.",
    "Designed, built and deployed solo with React, Node.js, Express and MongoDB.",
  ],
  links: [
    { label: "GitHub", href: "https://github.com/RameshNaik03" },
    { label: "LinkedIn", href: "https://linkedin.com/in/ramesh-naik-142946280" },
    { label: "Source code", href: "https://github.com/RameshNaik03/resume-builder" },
  ],
};
