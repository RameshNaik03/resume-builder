// Small toggles shared by the landing page's workbench and job sandbox. All are real buttons
// with aria-pressed, 36px tall with a mouse and 44px on touch screens.

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const BASE = `inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-left type-small transition-colors pointer-coarse:min-h-11 ${FOCUS}`;

// look: "chip" (a target job: filled accent when on), "segment" (a view tab or sample: white
// raised when on), "outline" (a template: accent border when on)
const LOOKS = {
  chip: { on: "bg-accent font-semibold text-on-accent", off: "text-fg-muted hover:bg-surface hover:text-fg" },
  segment: { on: "bg-surface font-semibold text-fg shadow-soft", off: "text-fg-muted hover:text-fg" },
  outline: { on: "rounded-full border border-accent bg-surface font-semibold text-fg", off: "rounded-full border border-line-strong text-fg-muted hover:text-fg" },
};

export function PressButton({ pressed, onClick, look = "chip", className = "", children, ...props }) {
  const { on, off } = LOOKS[look];
  return (
    <button type="button" aria-pressed={pressed} onClick={onClick} className={`${BASE} ${pressed ? on : off} ${className}`} {...props}>
      {children}
    </button>
  );
}

// A skill the job asks for that the resume doesn't show. The reader answers; nothing is ever
// added to the resume text. answer: "yes" | "no" | undefined; onAnswer(value) toggles it.
export function SkillGapRow({ skill, answer, onAnswer, className = "" }) {
  const status = answer === "yes" ? "Confirmed by you: you'd add where you used it, in your own words." : answer === "no" ? "On your list to learn." : "";
  const answerButton = (value, label, onClass) => (
    <button
      type="button"
      aria-pressed={answer === value}
      onClick={() => onAnswer(answer === value ? undefined : value)}
      className={`min-h-9 rounded-lg border px-3 type-small transition-colors pointer-coarse:min-h-11 ${FOCUS} ${
        answer === value ? `font-semibold ${onClass}` : "border-line-strong bg-surface text-fg hover:bg-surface-2"
      }`}
    >
      {label}
      <span className="sr-only"> ({skill})</span>
    </button>
  );
  return (
    <li className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-lg border border-dashed border-line-strong px-3 py-2 ${className}`}>
      <p className="min-w-0 type-small">
        <strong className="font-semibold text-fg">{skill}</strong>
        {status && <span className="text-fg-muted"> · {status}</span>}
      </p>
      <span className="flex gap-2">
        {answerButton("yes", "I have this", "border-success bg-highlight text-highlight-fg")}
        {answerButton("no", "Not yet", "border-peach-fg bg-peach text-peach-fg")}
      </span>
    </li>
  );
}
