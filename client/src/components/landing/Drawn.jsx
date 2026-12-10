// The landing page's small hand-made touches and frames:
//   HandUnderline - an amber pen stroke under a word (decoration)
//   HandNote      - a handwritten note (Caveat, amber) with a small drawn arrow; the words are
//                   real text, the arrow is decoration
//   BrowserFrame  - a plain browser window (grey bar, three dots, a URL pill) around a screenshot
//   ShotFrame     - a light grey backdrop around a screenshot
// Only HandUnderline and the two HandNotes use the amber and the handwriting.

export function HandUnderline() {
  return (
    <svg aria-hidden="true" viewBox="0 0 220 18" preserveAspectRatio="none" className="pointer-events-none absolute -bottom-2.5 left-0 h-3.5 w-full text-highlight">
      <path d="M4 12 C 48 5, 120 3, 216 8" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <path d="M22 15 C 80 9, 150 9, 200 12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
    </svg>
  );
}

// A loose arrow drawn from the note up and to the left, toward what it points at
function HandArrow() {
  return (
    <svg aria-hidden="true" viewBox="0 0 56 48" className="h-10 w-12 shrink-0">
      <path d="M50 42 C 40 38, 22 30, 13 9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M6 17 L12.5 7.5 L21 14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function HandNote({ children, className = "" }) {
  return (
    <p className={`flex items-start gap-1 type-hand text-note ${className}`}>
      <HandArrow />
      <span className="pt-5">{children}</span>
    </p>
  );
}

export function BrowserFrame({ url, className = "", children }) {
  return (
    <div className={`overflow-hidden rounded-xl border border-line bg-surface shadow-raised ${className}`}>
      <div aria-hidden="true" className="flex items-center gap-3 border-b border-line bg-surface-2 px-3 py-2">
        <span className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="size-2.5 rounded-full bg-line-strong" />
        </span>
        <span className="min-w-0 flex-1 truncate rounded-md bg-surface px-3 py-0.5 text-center text-xs text-fg-subtle">{url}</span>
      </div>
      {children}
    </div>
  );
}

export function ShotFrame({ className = "", children }) {
  return <div className={`rounded-2xl border border-line bg-wash p-3 sm:p-5 ${className}`}>{children}</div>;
}
