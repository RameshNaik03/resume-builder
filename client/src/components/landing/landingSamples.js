import { PALETTES } from "../../templates/foundation/tokens";
import { LAYOUTS } from "../../templates/registry";

// The landing page's sample text, in one place: the sample resume in the hero, Rex's message and
// the "How it works" steps.
// Everything is fictional: the person ("Your Name") and the employers (Ledgerly, Northwind
// Health). landingSamples.test.mjs checks the resume stays honest and fictional: its summary
// claims no skill the resume doesn't list, and it names no real company.

// The hero's sample resume, drawn in the Classic template's style (SampleResume.jsx)
export const SAMPLE_RESUME = {
  name: "Your Name",
  headline: "Senior Frontend Engineer",
  contact: "you@example.com · Your city · github.com/you",
  summary: "Frontend engineer with 7 years of experience building fast, accessible web products in React and TypeScript.",
  jobs: [
    {
      title: "Senior Frontend Engineer",
      company: "Ledgerly",
      dates: "2022 – Present",
      bullets: ["Led a team of 5 rebuilding the payments dashboard", "Cut page load time from 4.1s to 1.6s"],
    },
    {
      title: "Frontend Engineer",
      company: "Northwind Health",
      dates: "2019 – 2022",
      bullets: ["Grew self-service bookings from 20% to 65%"],
    },
  ],
  skills: ["React", "TypeScript", "Next.js", "GraphQL", "Node.js", "Accessibility"],
};

// The fictional employers the sample may name
export const FICTIONAL_EMPLOYERS = ["Ledgerly", "Northwind Health"];

// The Classic template's own palette (navy): the sheet is paper, the same in both themes
export const CLASSIC_PALETTE = PALETTES.find((palette) => palette.id === "navy");

// Rex's one message (Rex.jsx)
export const REX_MESSAGE = "Hi, I'm Rex! Want help building your resume?";

// The templates a user can pick from (one per layout; each comes in several palettes)
export const TEMPLATE_COUNT = LAYOUTS.length;

// "How it works" (HowItWorks.jsx): three steps, each describing something the app really does
export const STEPS = [
  {
    id: "build",
    title: "Pick a template and add your details",
    text: `Choose from ${TEMPLATE_COUNT} clean templates and fill in a simple form. Your resume updates live as you type.`,
  },
  {
    id: "match",
    title: "Paste the job and check your match",
    text: "See your ATS score and the keywords you are missing. Tailoring rewords your real experience and asks before adding any skill.",
  },
  {
    id: "download",
    title: "Download and apply",
    text: "Get a clean PDF that recruiters and ATS software both read correctly. Keep one version for every job.",
  },
];
