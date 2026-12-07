import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "../ui/Button";
import { REX_MESSAGE } from "./landingSamples";

// Rex, the landing page's helper: a small robot in the bottom-right corner, closed at first.
// Clicking him opens one short message with a "Build my resume" button; clicking again closes
// it. He bobs gently, but not when the user asks for reduced motion.

function Robot() {
  return (
    <svg viewBox="0 0 76 88" className="size-full" aria-hidden="true">
      <line x1="38" y1="6" x2="38" y2="16" strokeWidth="3" strokeLinecap="round" className="stroke-accent" />
      <circle cx="38" cy="5" r="4" className="fill-warning" />
      <rect x="14" y="16" width="48" height="36" rx="12" className="fill-accent" />
      <rect x="20" y="23" width="36" height="20" rx="8" className="fill-accent-soft" />
      <circle cx="30" cy="33" r="3.5" className="fill-fg" />
      <circle cx="46" cy="33" r="3.5" className="fill-fg" />
      <path d="M32 39 Q38 43 44 39" strokeWidth="2" fill="none" strokeLinecap="round" className="stroke-fg" />
      <rect x="22" y="55" width="32" height="24" rx="8" className="fill-accent" />
      <rect x="10" y="57" width="9" height="20" rx="4.5" className="fill-accent" />
      <rect x="57" y="57" width="9" height="20" rx="4.5" className="fill-accent" />
    </svg>
  );
}

export default function Rex({ buildPath }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed right-4 bottom-4 z-30 flex max-w-full items-end gap-2.5 pl-4 sm:right-5 sm:bottom-5" data-testid="rex">
      {open && (
        <div id="rex-message" role="status" className="flex w-60 max-w-full min-w-0 flex-col gap-2.5 rounded-xl border border-line-strong bg-surface p-4 shadow-overlay">
          <p className="type-label font-normal text-fg">{REX_MESSAGE}</p>
          <Button as={Link} to={buildPath} variant="primary" size="sm" className="self-start pointer-coarse:h-11">
            Build my resume
          </Button>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={open ? "Hide Rex, the resume helper" : "Ask Rex, the resume helper"}
        aria-expanded={open}
        aria-controls={open ? "rex-message" : undefined}
        className="h-17.5 w-15 shrink-0 rounded-xl motion-safe:animate-bob focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Robot />
      </button>
    </div>
  );
}
