import { useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Check, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import usePageTitle from "../hooks/usePageTitle";
import usePrefersReducedMotion from "../hooks/usePrefersReducedMotion";
import Button from "../components/ui/Button";
import { Alert } from "../components/ui/Display";
import Wordmark from "../components/ui/Wordmark";
import Workbench from "../components/landing/Workbench";
import JobSandbox from "../components/landing/JobSandbox";
import Rex from "../components/landing/Rex";

// The home page, inside the AppShell (the shared top bar). In order:
//   the hero (headline and actions; the workbench demo: tailoring and the ATS X-ray), the job
//   sandbox, "Built for clarity", "How it works", the footer, and Rex the helper in the corner.
// Every sample on the page is fictional and comes from components/landing/landingSamples.js,
// where a unit test checks that tailoring never invents a fact. Nothing calls the API.

const SECTION = "mx-auto w-full max-w-6xl px-4 sm:px-8";

const TAGS = [
  { label: "Resume builder", className: "bg-peach text-peach-fg" },
  { label: "ATS X-ray", className: "bg-sage text-sage-fg" },
  { label: "Job tailoring", className: "bg-sky text-sky-fg" },
];
const FACTS = [
  { title: "Text-based", text: "PDFs the ATS reads in order" },
  { title: "Nothing", text: "invented about you" },
  { title: "Free", text: "to build and download" },
];
const OTHERS = [
  "Add skills and results you never had to match a job.",
  "Use two-column layouts and skill bars that ATS software reads out of order.",
  "Change your resume without showing you what changed.",
];
const OURS = [
  "Rewords and reorders only what your resume already shows.",
  "Asks before adding a missing skill, and lists it to learn if you don't have it.",
  "Shows every change, so you accept or reject each one.",
];
const STEPS = ["Upload your CV or start from a template", "Review every suggested change before it's applied", "Download a PDF that people and the ATS both read correctly"];
// Example suggestions: each rewording keeps the original's facts (and numbers)
const CHANGES = [
  { tag: "Accepted · stronger action verb", before: "I was responsible for the website.", after: "Built and maintained the company website." },
  { tag: "Accepted · matches the job's wording", before: "Made pages load faster (4.1s to 1.6s).", after: "Improved page load time from 4.1s to 1.6s." },
];

export default function Landing() {
  usePageTitle("Clear, honest resumes");
  const { user } = useAuth();
  const buildPath = user ? "/dashboard" : "/register";
  const location = useLocation();
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();
  const sandboxHeading = useRef(null);
  // Set by Settings > Your data after deleting the account (cleared when dismissed)
  const accountDeleted = location.state?.notice === "account-deleted";

  // "Test it against a job": scroll to the sandbox and move focus to its heading
  const goToSandbox = (event) => {
    event.preventDefault();
    sandboxHeading.current?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    sandboxHeading.current?.focus({ preventScroll: true });
  };

  return (
    <>
      {accountDeleted && (
        <div className={`${SECTION} pt-6`}>
          <Alert tone="success" title="Your account has been deleted" onDismiss={() => navigate(".", { replace: true, state: null })} data-testid="account-deleted-notice">
            Your account and everything in it are gone for good. We've sent a confirmation to your email. Thanks for using ResumeCraft.
          </Alert>
        </div>
      )}

      {/* ---------- Hero: the pitch and the workbench ---------- */}
      <div className="overflow-x-clip">
        <section className={`${SECTION} grid items-start gap-12 pt-8 pb-16 sm:pt-12 lg:grid-cols-12 lg:gap-12`}>
          <div className="flex flex-col gap-5 motion-safe:animate-fade-in lg:col-span-5 lg:pt-4">
            <ul className="flex flex-wrap gap-2" aria-label="What ResumeCraft does">
              {TAGS.map((tag) => (
                <li key={tag.label} className={`rounded-full px-3 py-1 type-small font-medium ${tag.className}`}>
                  {tag.label}
                </li>
              ))}
            </ul>
            <h1 className="type-hero text-balance text-fg lg:text-5xl lg:leading-none">
              A resume that's <em className="text-accent">clear, honest</em> and ready to send.
            </h1>
            <p className="max-w-md text-lg leading-relaxed text-fg-muted">
              Start from one honest resume. Tailor it to each job by reordering and rewording what you've really done, and see exactly what the ATS reads before you apply.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Button as={Link} to={buildPath} variant="primary" size="lg">
                Build my resume
              </Button>
              <Button as="a" href="#sandbox" size="lg" onClick={goToSandbox}>
                Test it against a job
              </Button>
            </div>
            <dl className="mt-2 grid grid-cols-3 gap-4 border-t border-line pt-5">
              {FACTS.map((fact) => (
                <div key={fact.title} className="flex min-w-0 flex-col">
                  <dt className="font-title text-xl font-medium text-fg sm:text-2xl">{fact.title}</dt>
                  <dd className="text-xs text-fg-muted">{fact.text}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative min-w-0 lg:col-span-7">
            {/* Soft shapes behind the workbench (decoration only) */}
            <div aria-hidden="true" className="absolute top-24 -right-10 hidden size-56 rounded-full bg-peach sm:block" />
            <div aria-hidden="true" className="absolute bottom-36 -left-9 hidden size-36 rotate-12 rounded-3xl bg-sage sm:block" />
            <Workbench />
          </div>
        </section>
      </div>

      {/* ---------- The job sandbox ---------- */}
      <div className={`${SECTION} pb-18`}>
        <JobSandbox headingRef={sandboxHeading} />
      </div>

      {/* ---------- Built for clarity ---------- */}
      <section aria-labelledby="clarity" className={`${SECTION} flex flex-col gap-6 pb-18`}>
        <h2 id="clarity" className="text-center type-h1 text-balance text-fg">
          Built for clarity, not keyword stuffing.
        </h2>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface-2 p-6">
            <h3 className="font-title text-2xl font-medium text-fg-muted">Many AI resume tools</h3>
            <ul className="flex flex-col gap-3">
              {OTHERS.map((text) => (
                <li key={text} className="flex gap-2.5 type-body text-fg">
                  <X className="mt-1 size-4 shrink-0 text-danger" aria-hidden="true" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-3 rounded-2xl border-2 border-accent/30 bg-surface p-6 shadow-soft">
            <h3 className="font-title text-2xl font-medium text-fg">ResumeCraft</h3>
            <ul className="flex flex-col gap-3">
              {OURS.map((text) => (
                <li key={text} className="flex gap-2.5 type-body text-fg">
                  <Check className="mt-1 size-4 shrink-0 text-success" aria-hidden="true" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section aria-labelledby="how-it-works" className="border-y border-sage-line bg-sage-wash">
        <div className={`${SECTION} grid gap-12 py-16 lg:grid-cols-12 lg:gap-14`}>
          <div className="flex flex-col gap-4 lg:col-span-5">
            <p className="type-small text-fg-muted">How it works</p>
            <h2 id="how-it-works" className="type-h1 text-fg">
              Better wording. Never made‑up facts.
            </h2>
            <p className="max-w-md type-body text-fg-muted">
              Upload your CV, pick a job, and ResumeCraft rewrites for clarity and keywords. Every change is checked against what your resume already says. If you haven't done it, it isn't added.
            </p>
            <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5 type-body text-fg marker:text-fg-muted">
              {STEPS.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>

          <div className="flex min-w-0 flex-col gap-3 lg:col-span-7">
            <p className="flex flex-wrap items-baseline gap-3">
              <span className="type-small text-fg-muted">ATS score</span>
              <span className="font-title text-4xl text-fg-muted">52</span>
              <span aria-hidden="true" className="text-fg-muted">
                →
              </span>
              <span className="sr-only">to</span>
              <span className="font-title text-4xl text-success">87</span>
            </p>
            {CHANGES.map((change) => (
              <div key={change.tag} className="rounded-xl border border-line bg-surface px-4.5 py-4">
                <p className="mb-1.5 text-xs font-semibold text-success">{change.tag}</p>
                <p className="text-fg-muted line-through">
                  <span className="sr-only">Before: </span>
                  {change.before}
                </p>
                <p className="mt-0.5 text-fg">
                  <span className="sr-only">After: </span>
                  {change.after}
                </p>
              </div>
            ))}
            <div className="rounded-xl border border-warning/30 bg-warning-soft px-4.5 py-4">
              <p className="mb-1.5 text-xs font-semibold text-warning">Blocked by the honesty check</p>
              <p className="text-fg">Add "Kubernetes" to Skills</p>
              <p className="mt-0.5 text-fg-muted">Not in your resume, so it isn't added. It's listed under "Skills to consider" instead.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Footer ---------- */}
      <footer className={`${SECTION} flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-7 pb-32 sm:pb-7`}>
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
          <Wordmark />
          <p className="type-small text-fg-muted">Clear, honest resumes that read well to people and to the ATS.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 type-small sm:pr-32">
          <Link to="/ats-checker" className="text-fg-muted hover:text-fg">
            ATS checker
          </Link>
          {!user && (
            <Link to="/login" className="text-fg-muted hover:text-fg">
              Log in
            </Link>
          )}
        </nav>
      </footer>

      <Rex buildPath={buildPath} />
    </>
  );
}
