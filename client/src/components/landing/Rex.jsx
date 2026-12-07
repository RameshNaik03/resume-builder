import { useState } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import Button from "../ui/Button";
import { REX_TIPS } from "./landingSamples";

// Rex, the landing page's resume helper: a small robot in the bottom-right corner with a speech
// bubble of tips. Click Rex to open or close the bubble. He bobs and waves, but not when the
// user asks for reduced motion. The bubble starts open on wide screens and closed on phones,
// where it would cover the page.
const startsOpen = () => typeof window === "undefined" || window.matchMedia("(min-width: 640px)").matches;

function Robot() {
  return (
    <svg viewBox="0 0 76 88" className="size-full" aria-hidden="true">
      <ellipse cx="38" cy="84" rx="20" ry="3" className="fill-fg opacity-10" />
      <line x1="38" y1="6" x2="38" y2="16" strokeWidth="3" strokeLinecap="round" className="stroke-accent" />
      <circle cx="38" cy="5" r="4" className="fill-warning" />
      <rect x="14" y="16" width="48" height="36" rx="12" className="fill-accent" />
      <rect x="20" y="23" width="36" height="20" rx="8" className="fill-accent-soft" />
      <circle cx="30" cy="33" r="3.5" className="fill-fg" />
      <circle cx="46" cy="33" r="3.5" className="fill-fg" />
      <path d="M32 39 Q38 43 44 39" strokeWidth="2" fill="none" strokeLinecap="round" className="stroke-fg" />
      <rect x="22" y="55" width="32" height="24" rx="8" className="fill-accent" />
      <rect x="30" y="61" width="16" height="11" rx="2" className="fill-canvas" />
      <line x1="33" y1="65" x2="43" y2="65" strokeWidth="1.5" className="stroke-accent" />
      <line x1="33" y1="68.5" x2="40" y2="68.5" strokeWidth="1.5" className="stroke-accent" />
      {/* The waving arm turns at the shoulder */}
      <g className="motion-safe:animate-wave" style={{ transformOrigin: "22px 50px" }}>
        <rect x="10" y="52" width="9" height="20" rx="4.5" transform="rotate(25 14 56)" className="fill-accent" />
      </g>
      <rect x="57" y="57" width="9" height="20" rx="4.5" className="fill-accent" />
    </svg>
  );
}

export default function Rex({ buildPath }) {
  const [open, setOpen] = useState(startsOpen);
  const [tip, setTip] = useState(0);
  const lastTip = tip === REX_TIPS.length - 1;

  return (
    <div className="fixed right-4 bottom-4 z-30 flex max-w-full items-end gap-2.5 pl-4 sm:right-5 sm:bottom-5" data-testid="rex">
      {open && (
        <section id="rex-bubble" aria-label="Rex, the resume helper" className="flex w-72 max-w-full min-w-0 flex-col gap-2.5 rounded-xl border border-line-strong bg-surface p-4 shadow-overlay">
          <div className="flex items-center justify-between gap-2">
            <p className="type-small font-semibold text-fg">Rex · resume helper</p>
            <Button variant="ghost" iconOnly icon={X} aria-label="Close the helper" onClick={() => setOpen(false)} className="-my-1.5 -mr-2 pointer-coarse:size-11" />
          </div>
          <p className="type-label font-normal text-fg" aria-live="polite" data-testid="rex-tip">
            {REX_TIPS[tip]}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button as={Link} to={buildPath} variant="primary" size="sm" className="pointer-coarse:h-11">
              Build my resume
            </Button>
            <Button size="sm" onClick={() => setTip(lastTip ? 0 : tip + 1)} className="pointer-coarse:h-11">
              {lastTip ? "Start over" : "Next tip"}
            </Button>
          </div>
        </section>
      )}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={open ? "Hide Rex, the resume helper" : "Ask Rex, the resume helper"}
        aria-expanded={open}
        aria-controls={open ? "rex-bubble" : undefined}
        className="h-16 w-14 shrink-0 sm:h-22 sm:w-19 rounded-xl motion-safe:animate-bob focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Robot />
      </button>
    </div>
  );
}
