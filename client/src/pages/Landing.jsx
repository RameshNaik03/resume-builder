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
import SectionHeading from "../components/landing/SectionHeading";

// The home page, inside the AppShell (the shared top bar), which gives it the brighter .fresh
// look (styles/design-system.css). Simple and static: the hero (a badge, the pitch, two actions,
// then the sample resume in a gradient frame beside an ATS match card), "How it works" (three
// steps), "What it does" (four feature cards), the gradient "Ready to build yours?" band, the
// footer, and Rex the helper in the corner (closed at first). The sample resume's and the steps'
// text is in components/landing/landingSamples.js. Nothing here calls the API or loads the
// template engine.

const SECTION = "mx-auto w-full max-w-6xl px-4 sm:px-8";

const FEATURES = [
  { icon: FileText, title: "ATS-friendly templates", text: "Clean layouts that applicant tracking systems read in the right order.", tint: "bg-tint-blue text-tint-blue-fg" },
  { icon: ShieldCheck, title: "Honest job tailoring", text: "Reorders and rewords your real experience for each job. Never invents anything.", tint: "bg-tint-violet text-tint-violet-fg" },
  { icon: SearchCheck, title: "ATS checker", text: "See your score and exactly what to fix before you apply.", tint: "bg-tint-pink text-tint-pink-fg" },
  { icon: MessageSquareText, title: "Cover letters", text: "Write a matching cover letter for each job from the same details.", tint: "bg-tint-mint text-tint-mint-fg" },
];

// The keywords in the hero's side card: found in the sample, and one the job asks for that it lacks
const KEYWORDS = ["React", "TypeScript", "Node.js"];

// Beside the sample resume: what checking it against a job shows (decoration, hidden from
// screen readers like the steps' drawings)
function MatchPreview() {
  return (
    <div aria-hidden="true" className="flex w-full max-w-md flex-col gap-4 sm:flex-row lg:w-60 lg:flex-col">
      <div className="flex-1 rounded-2xl border border-line bg-surface p-5 shadow-raised">
        <div className="flex items-baseline justify-between">
          <span className="type-label text-fg-muted">ATS match</span>
          <span className="text-2xl font-bold tracking-heading text-fg">82%</span>
        </div>
        <div className="mt-3 h-2 rounded-full bg-surface-2">
          <div className="h-full w-4/5 rounded-full bg-brand" />
        </div>
      </div>
      <div className="flex-1 rounded-2xl border border-line bg-surface p-5 shadow-raised">
        <p className="type-label text-fg-muted">Keywords found</p>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {KEYWORDS.map((keyword) => (
            <li key={keyword} className="rounded-full bg-tint-blue px-2.5 py-1 text-xs font-semibold text-tint-blue-fg">
              {keyword}
            </li>
          ))}
          <li className="rounded-full border border-dashed border-line-strong px-2.5 py-1 text-xs font-semibold text-fg-muted">Docker?</li>
        </ul>
      </div>
    </div>
  );
}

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
      <div className="relative overflow-x-clip">
        {/* The soft glow behind the hero (decoration only) */}
        <div aria-hidden="true" className="hero-glow pointer-events-none absolute inset-x-0 top-0 h-160" />
        <section className={`${SECTION} relative flex flex-col items-center gap-14 pt-14 pb-20 sm:pt-20 lg:pb-24`}>
          <div className="flex flex-col items-center gap-6 text-center motion-safe:animate-fade-in">
            <p className="rounded-full border border-line bg-surface px-3.5 py-1.5 type-small font-medium text-fg-muted shadow-soft">
              <span className="font-bold text-brand-ink">New</span> · ATS checker and job tailoring
            </p>
            <h1 className="type-landing-hero max-w-4xl text-balance text-fg">
              Build a resume that gets you <em className="text-gradient-brand not-italic">the interview</em>
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-balance text-fg-muted">
              Build it in a clean template, check it against the job, and download a PDF that people and ATS software both read correctly.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button as={Link} to={buildPath} variant="brand" size="lg">
                Build my resume
              </Button>
              <Button as={Link} to="/ats-checker" variant="soft" size="lg">
                Check my resume
              </Button>
            </div>
            <p className="type-small text-fg-muted">Free to use · No credit card</p>
          </div>

          <div className="flex w-full flex-col items-center gap-6 lg:flex-row lg:items-center lg:justify-center lg:gap-8">
            {/* A thin gradient border around the sample */}
            <div className="w-full max-w-xl rounded-3xl bg-brand p-px shadow-raised">
              <div className="flex justify-center rounded-3xl bg-wash p-4 sm:p-8">
                <SampleResume />
              </div>
            </div>
            <MatchPreview />
          </div>
        </section>
      </div>

      {/* ---------- How it works ---------- */}
      <div className="bg-wash">
        <HowItWorks className={`${SECTION} py-20 lg:py-24`} />
      </div>

      {/* ---------- Features ---------- */}
      <section aria-labelledby="what-it-does" className={`${SECTION} py-20 lg:py-24`}>
        <SectionHeading id="what-it-does" label="What it does" title="What it does" subtitle="Everything you need to apply with confidence, in one place." />
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text, tint }) => (
            <li key={title} className="flex flex-col gap-2.5 rounded-feature border border-line bg-surface p-7">
              <span aria-hidden="true" className={`mb-1 grid size-12 place-items-center rounded-2xl ${tint}`}>
                <Icon className="size-5.5" strokeWidth={1.9} />
              </span>
              <h3 className="text-xl font-bold tracking-heading text-fg">{title}</h3>
              <p className="type-body text-fg-muted">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- Call to action ---------- */}
      <section aria-labelledby="ready" className={`${SECTION} pb-20 lg:pb-24`}>
        <div className="focus-ring-on-brand flex flex-col items-center gap-4 rounded-3xl bg-brand-deep px-6 py-14 text-center text-on-brand shadow-brand sm:py-16">
          <h2 id="ready" className="type-landing-display text-balance">
            Ready to build yours?
          </h2>
          <p className="text-lg">It takes a few minutes, and it's free.</p>
          <Button as={Link} to={buildPath} variant="onBrand" size="lg" className="mt-2">
            Build my resume
          </Button>
        </div>
      </section>

      {/* ---------- Footer ---------- */}
      <footer className={SECTION}>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line pt-6 pb-28 sm:pb-10">
          <Wordmark variant="brand" />
          <p className="type-small text-fg-muted">Clear, honest resumes, ready to send.</p>
        </div>
      </footer>

      <Rex buildPath={buildPath} />
    </>
  );
}
