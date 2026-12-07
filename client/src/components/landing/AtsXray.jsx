import { useId, useState } from "react";
import { TONE_TEXT, scoreTone } from "../ats/atsHelpers";
import { MASTER, SAMPLE_TEMPLATES, XRAY_SAMPLES } from "./landingSamples";
import { PressButton } from "./Toggles";

// The workbench's ATS X-ray: the same resume as a recruiter sees it (left) and as an ATS reads
// it (right), split by a slider. Two samples: a two-column Word CV, whose text comes out
// jumbled, and a ResumeCraft template, whose text comes out in order.
const navy = SAMPLE_TEMPLATES[0].palette;
const [lead, speed] = ["lead", "speed"].map((id) => MASTER.jobs[0].bullets[id]);
const booking = MASTER.jobs[1].bullets.booking;
const SKILL_LINE = MASTER.skills.slice(0, 4).join(", ");

// What a recruiter sees: the two-column CV (titles and dates in a left column) or the template
function RecruiterView({ sample }) {
  const [ledgerly, northwind] = MASTER.jobs;
  if (sample === "word") {
    return (
      <div className="grid grid-cols-3 gap-4" style={{ color: navy.text }}>
        <div className="space-y-6 pt-20" style={{ color: navy.muted }}>
          {[ledgerly, northwind].map((job) => (
            <p key={job.id}>
              <strong className="block font-semibold" style={{ color: navy.text }}>
                {job.title}
              </strong>
              {job.dates}
            </p>
          ))}
        </div>
        <div className="col-span-2">
          <p className="text-2xl font-bold tracking-widest uppercase">{MASTER.name}</p>
          <p className="mt-4 mb-1 text-xs font-semibold tracking-widest" style={{ color: navy.accent }}>
            E X P E R I E N C E
          </p>
          <p>• {lead}</p>
          <p className="mb-2">• {speed}</p>
          <p>• {booking}</p>
          <p className="mt-2 italic" style={{ color: navy.muted }}>
            {ledgerly.company} · {northwind.company}
          </p>
          <p className="mt-4 mb-1 text-xs font-semibold tracking-widest" style={{ color: navy.accent }}>
            S K I L L S
          </p>
          <p>{SKILL_LINE}</p>
        </div>
      </div>
    );
  }
  return (
    <div style={{ color: navy.text }}>
      <p className="text-center text-2xl font-bold tracking-tight">{MASTER.name}</p>
      <p className="text-center" style={{ color: navy.muted }}>
        {MASTER.headline}
      </p>
      <p className="mt-1 mb-3 text-center" style={{ color: navy.muted }}>
        {MASTER.contact}
      </p>
      <p className="mb-1 border-b pb-1 font-semibold tracking-wide uppercase" style={{ color: navy.accent, borderColor: navy.line }}>
        Experience
      </p>
      <div className="flex flex-wrap justify-between gap-x-2">
        <strong>
          {ledgerly.title} · {ledgerly.company}
        </strong>
        <span style={{ color: navy.muted }}>{ledgerly.dates}</span>
      </div>
      <p>• {lead}</p>
      <p className="mb-2">• {speed}</p>
      <div className="flex flex-wrap justify-between gap-x-2">
        <strong>
          {northwind.title} · {northwind.company}
        </strong>
        <span style={{ color: navy.muted }}>{northwind.dates}</span>
      </div>
      <p className="mb-3">• {booking}</p>
      <p className="mb-1 border-b pb-1 font-semibold tracking-wide uppercase" style={{ color: navy.accent, borderColor: navy.line }}>
        Skills
      </p>
      <p>{MASTER.skills.join(", ")}</p>
    </div>
  );
}

export default function AtsXray() {
  const [sample, setSample] = useState("word");
  const [split, setSplit] = useState(45);
  const captionId = useId();
  const current = XRAY_SAMPLES[sample];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Choose a sample" className="inline-flex flex-wrap gap-1 rounded-lg bg-surface-2 p-1">
          {Object.entries(XRAY_SAMPLES).map(([id, entry]) => (
            <PressButton key={id} look="segment" pressed={sample === id} onClick={() => setSample(id)}>
              {entry.label}
            </PressButton>
          ))}
        </div>
        <p className="type-small text-fg-muted" aria-live="polite">
          ATS readability{" "}
          <strong className={`font-semibold tabular-nums ${TONE_TEXT[scoreTone(current.score)]}`} data-testid="xray-score">
            {current.score} / 100
          </strong>
        </p>
      </div>

      <div className="relative h-120 overflow-hidden rounded-xl border border-line-strong shadow-raised sm:h-110" data-testid="xray-stage">
        <div className="light paper absolute inset-0 px-5 py-6 text-xs leading-relaxed sm:px-8">
          <RecruiterView sample={sample} />
        </div>
        {/* The ATS's text starts at the slider line and reflows as it moves, so it stays readable */}
        <div className="absolute inset-y-0 right-0 overflow-hidden border-l border-line-strong bg-surface-2 px-4 py-5 sm:px-5" style={{ left: `${split}%` }} data-testid="xray-ats">
          <p className="mb-2.5 type-eyebrow whitespace-nowrap text-fg-muted">WHAT THE ATS READS</p>
          {current.lines.map((line) => (
            <p key={line.text} className={`mb-0.5 rounded-sm px-1.5 font-mono text-xs leading-snug whitespace-pre-wrap ${line.warn ? "bg-warning-soft text-fg" : "text-fg"}`}>
              {line.text}
            </p>
          ))}
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-0.5 bg-accent" style={{ left: `calc(${split}% - 1px)` }} />
        <span aria-hidden="true" className="absolute bottom-2.5 left-3 rounded-full bg-surface px-2 py-0.5 text-xs text-fg-muted shadow-soft">
          What a recruiter sees
        </span>
      </div>

      <label className="flex items-center gap-3 type-small text-fg-muted">
        <span aria-hidden="true">Recruiter</span>
        <input
          type="range"
          min="0"
          max="100"
          value={split}
          onChange={(event) => setSplit(Number(event.target.value))}
          aria-label="Compare the recruiter view with the ATS view"
          aria-valuetext={`${split}% recruiter view, ${100 - split}% ATS view`}
          aria-describedby={captionId}
          className="min-h-11 flex-1 accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        />
        <span aria-hidden="true">ATS</span>
      </label>
      <p id={captionId} className="min-h-10 type-small text-fg-muted">
        {current.caption}
      </p>
    </div>
  );
}
