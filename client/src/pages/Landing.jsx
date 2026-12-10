import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import usePageTitle from "../hooks/usePageTitle";
import Button from "../components/ui/Button";
import { Alert } from "../components/ui/Display";
import HowItWorks from "../components/landing/HowItWorks";
import { BrowserFrame, HandNote, HandUnderline } from "../components/landing/Drawn";
import { AUTHOR, FACTS, HERO_IMAGE } from "../components/landing/landingSamples";

// The home page, inside the AppShell (the shared top bar), which gives it the "human" look
// (.human in styles/design-system.css): white, DM Sans, one solid blue. Static, no API calls:
//   the hero (the pitch and a real screenshot of the editor), a strip of facts, "How it works"
//   (three steps with screenshots), "Why I built this", a closing row and the footer.
// The text that depends on the app (numbers, steps, screenshots) is in
// components/landing/landingSamples.js; the screenshots are in client/public/landing.

const SECTION = "mx-auto w-full max-w-6xl px-4 sm:px-8";
const YEAR = new Date().getFullYear(); // The footer's ©
const TEXT_LINK = "rounded-sm font-bold text-fg underline decoration-2 underline-offset-4 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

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
        <section className={`${SECTION} grid items-center gap-12 pt-12 pb-16 sm:pt-16 lg:grid-cols-2 lg:gap-14 lg:pt-20 lg:pb-24`}>
          <div className="flex flex-col gap-6">
            <p className="type-label font-medium text-accent">Free resume builder · ATS checker · job tailoring</p>
            <h1 className="type-human-hero text-balance text-fg">
              Write your resume once. Tailor it for every job,{" "}
              <span className="relative inline-block whitespace-nowrap">
                honestly.
                <HandUnderline />
              </span>
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-fg-muted">
              Pick a template, paste a job description, and see exactly which keywords you're missing. ResumeCraft never adds a skill you don't have.
            </p>
            <div className="flex flex-wrap items-center gap-x-7 gap-y-4 pt-1">
              <Button as={Link} to={buildPath} variant="solid" size="lg">
                Build my resume, it's free
              </Button>
              <Link to="/ats-checker" className={TEXT_LINK}>
                Check an existing resume <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          <figure className="flex flex-col">
            <BrowserFrame url="/editor" className="rotate-1">
              <img src={HERO_IMAGE.src} width={HERO_IMAGE.width} height={HERO_IMAGE.height} alt={HERO_IMAGE.alt} fetchPriority="high" className="block h-auto w-full" />
            </BrowserFrame>
            <HandNote className="mt-2 mr-6 self-end">live preview as you type</HandNote>
          </figure>
        </section>
      </div>

      {/* ---------- Facts ---------- */}
      <div className="border-y border-line bg-wash">
        <ul aria-label="ResumeCraft in short" className={`${SECTION} grid grid-cols-1 gap-x-8 gap-y-4 py-7 sm:grid-cols-2 lg:grid-cols-4`}>
          {FACTS.map((fact) => (
            <li key={fact} className="flex items-center gap-2.5 type-label text-fg">
              <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-accent" />
              {fact}
            </li>
          ))}
        </ul>
      </div>

      {/* ---------- How it works ---------- */}
      <HowItWorks className={`${SECTION} py-20 lg:py-28`} />

      {/* ---------- Why I built this ---------- */}
      <section id="why" aria-labelledby="why-heading" className={`${SECTION} scroll-mt-20 pb-20 lg:pb-28`}>
        <div className="flex flex-col gap-6 rounded-2xl border border-l-4 border-line border-l-accent bg-surface p-6 sm:flex-row sm:p-10">
          <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-full bg-accent-soft text-lg font-bold text-accent">
            {AUTHOR.initials}
          </span>
          <div className="flex max-w-2xl flex-col gap-4">
            <h2 id="why-heading" className="type-human-display text-fg">
              Why I built this
            </h2>
            {AUTHOR.paragraphs.map((paragraph) => (
              <p key={paragraph} className="text-lg leading-relaxed text-fg-muted">
                {paragraph}
              </p>
            ))}
            <ul aria-label="Find me online" className="flex flex-wrap gap-x-6 gap-y-2 pt-1">
              {AUTHOR.links.map(({ label, href }) => (
                <li key={href}>
                  <a href={href} className={TEXT_LINK}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- Closing row ---------- */}
      <section aria-labelledby="next-application" className={`${SECTION} pb-20 lg:pb-24`}>
        <div className="flex flex-col gap-6 border-t-4 border-fg pt-10 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="next-application" className="type-human-display text-balance text-fg">
            Your next application starts here.
          </h2>
          <Button as={Link} to={buildPath} variant="solid" size="lg" className="self-start sm:self-auto">
            Build my resume, it's free
          </Button>
        </div>
      </section>

      {/* ---------- Footer ---------- */}
      <footer className={SECTION}>
        <div className="flex flex-col gap-2 border-t border-line pt-6 pb-10 sm:flex-row sm:items-baseline sm:justify-between">
          <p className="type-small text-fg-muted">© {YEAR} ResumeCraft · made in Berlin by Ramesh Naik Pathlavath</p>
          <p className="type-small text-fg-muted">Clear, honest resumes, ready to send.</p>
        </div>
      </footer>
    </>
  );
}
