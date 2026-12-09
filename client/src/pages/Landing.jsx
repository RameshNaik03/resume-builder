import { Link, useLocation, useNavigate } from "react-router-dom";
import { FileText, MessageSquareText, SearchCheck, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import usePageTitle from "../hooks/usePageTitle";
import Button from "../components/ui/Button";
import { Alert } from "../components/ui/Display";
import Wordmark from "../components/ui/Wordmark";
import SampleResume from "../components/landing/SampleResume";
import Rex from "../components/landing/Rex";
import HowItWorks from "../components/landing/HowItWorks";

// The home page, inside the AppShell (the shared top bar). Simple and static: the hero (the
// pitch, two actions and a sample resume), "How it works" (three steps), "What it does" (four
// feature cards), a "Ready to build yours?" band, the footer, and Rex the helper in the corner
// (closed at first). The sample resume's and the steps' text is in
// components/landing/landingSamples.js. Nothing here calls the API or loads the template engine.

const SECTION = "mx-auto w-full max-w-6xl px-4 sm:px-8";

const TAGS = [
  { label: "Resume builder", className: "bg-peach text-peach-fg" },
  { label: "ATS checker", className: "bg-sage text-sage-fg" },
  { label: "Job tailoring", className: "bg-sky text-sky-fg" },
];
const FEATURES = [
  { icon: FileText, title: "ATS-friendly templates", text: "Clean layouts that applicant tracking systems read in the right order.", tint: "bg-peach text-peach-fg" },
  { icon: ShieldCheck, title: "Honest job tailoring", text: "Reorders and rewords your real experience for each job. Never invents anything.", tint: "bg-sage text-sage-fg" },
  { icon: SearchCheck, title: "ATS checker", text: "See your score and exactly what to fix before you apply.", tint: "bg-sky text-sky-fg" },
  { icon: MessageSquareText, title: "Cover letters", text: "Write a matching cover letter for each job from the same details.", tint: "bg-butter text-butter-fg" },
];

export default function Landing() {
  usePageTitle("Clear, honest resumes");
  const { user } = useAuth();
  const buildPath = user ? "/dashboard" : "/register";
  const location = useLocation();
  const navigate = useNavigate();
  // Set by Settings > Your data after deleting the account (cleared when dismissed)
  const accountDeleted = location.state?.notice === "account-deleted";

  return (
    <>
      {accountDeleted && (
        <div className={`${SECTION} pt-6`}>
          <Alert tone="success" title="Your account has been deleted" onDismiss={() => navigate(".", { replace: true, state: null })} data-testid="account-deleted-notice">
            Your account and everything in it are gone for good. We've sent a confirmation to your email. Thanks for using ResumeCraft.
          </Alert>
        </div>
      )}

      {/* ---------- Hero ---------- */}
      <div className="overflow-x-clip">
        <section className={`${SECTION} grid items-center gap-14 pt-10 pb-20 sm:pt-12 lg:grid-cols-2 lg:gap-16 lg:pb-24`}>
          <div className="flex flex-col gap-6 motion-safe:animate-fade-in">
            <ul className="flex flex-wrap gap-2" aria-label="What ResumeCraft does">
              {TAGS.map((tag) => (
                <li key={tag.label} className={`rounded-full px-3 py-1 type-small font-medium ${tag.className}`}>
                  {tag.label}
                </li>
              ))}
            </ul>
            <h1 className="type-hero text-balance text-fg lg:text-6xl lg:leading-none">
              A resume that's <em className="text-accent">clear, honest</em> and ready to send.
            </h1>
            <p className="max-w-md text-lg leading-relaxed text-fg-muted">
              Build it in a clean template, check it against the job, and download a PDF that people and ATS software both read correctly.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button as={Link} to={buildPath} variant="primary" size="lg">
                Build my resume
              </Button>
              <Button as={Link} to="/ats-checker" size="lg">
                Check my resume
              </Button>
            </div>
            <p className="type-small text-fg-muted">Free to use. No credit card.</p>
          </div>

          <div className="relative flex justify-center py-6">
            {/* Soft shapes behind the sample (decoration only) */}
            <div aria-hidden="true" className="absolute top-0 right-4 size-48 rounded-full bg-peach sm:size-60" />
            <div aria-hidden="true" className="absolute bottom-0 left-2 size-32 rotate-12 rounded-4xl bg-sage sm:size-40" />
            <SampleResume />
          </div>
        </section>
      </div>

      {/* ---------- How it works ---------- */}
      <HowItWorks className={`${SECTION} pb-20 lg:pb-24`} />

      {/* ---------- Features ---------- */}
      <section aria-labelledby="what-it-does" className={`${SECTION} pb-20 lg:pb-24`}>
        <div className="mb-10 flex flex-col items-center gap-3 text-center">
          <h2 id="what-it-does" className="type-display text-balance text-fg">
            What it does
          </h2>
          <p className="max-w-xl text-lg text-balance text-fg-muted">Everything you need to apply with confidence, in one place.</p>
        </div>
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text, tint }) => (
            <li key={title} className="flex flex-col gap-2.5 rounded-2xl border border-line bg-surface p-7 shadow-soft">
              <span aria-hidden="true" className={`grid size-11 place-items-center rounded-xl ${tint}`}>
                <Icon className="size-5.5" strokeWidth={1.8} />
              </span>
              <h3 className="font-title text-2xl font-medium text-fg">{title}</h3>
              <p className="type-body text-fg-muted">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- Call to action ---------- */}
      <section aria-labelledby="ready" className={`${SECTION} pb-20 lg:pb-24`}>
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-sage-line bg-sage-wash px-6 py-14 text-center">
          <h2 id="ready" className="type-display text-balance text-fg">
            Ready to build yours?
          </h2>
          <p className="type-body text-fg-muted">It takes a few minutes, and it's free.</p>
          <Button as={Link} to={buildPath} variant="primary" size="lg" className="mt-1">
            Build my resume
          </Button>
        </div>
      </section>

      {/* ---------- Footer ---------- */}
      <footer className={SECTION}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-t border-line pt-6 pb-28 sm:pb-10">
          <Wordmark />
          <p className="type-small text-fg-muted">Clear, honest resumes, ready to send.</p>
        </div>
      </footer>

      <Rex buildPath={buildPath} />
    </>
  );
}
