import { Check, CircleCheck, CircleHelp, Download } from "lucide-react";
import { STEPS } from "./landingSamples";

// The landing page's "How it works": three step cards, each a tinted drawing on top (decoration
// only, hidden from screen readers) and the step's text below. The drawings are plain divs, no
// images. The text is in landingSamples.js.

// A few grey lines standing in for text on a page
function Lines({ widths }) {
  return widths.map((width, index) => <span key={index} className={`block h-1 rounded-full bg-line ${width}`} />);
}

// A small template thumbnail; the chosen one is bigger, outlined and ticked
function Thumbnail({ chosen = false }) {
  return (
    <div className={`relative flex aspect-page flex-col gap-1.5 rounded-md bg-surface p-2 shadow-soft ${chosen ? "w-24 ring-2 ring-accent" : "w-16"}`}>
      <span className={`block h-1.5 w-1/2 rounded-full ${chosen ? "bg-accent" : "bg-line-strong"}`} />
      <Lines widths={["w-full", "w-5/6", "w-full", "w-2/3", "w-5/6"]} />
      {chosen && (
        <span className="absolute -top-2.5 -right-2.5 grid size-6 place-items-center rounded-full bg-accent text-on-accent shadow-soft">
          <Check className="size-3.5" strokeWidth={3} />
        </span>
      )}
    </div>
  );
}

function PickTemplate() {
  return (
    <div className="flex items-end gap-3">
      <Thumbnail />
      <Thumbnail chosen />
      <Thumbnail />
    </div>
  );
}

const NOTE = "flex items-start gap-2 rounded-lg bg-surface p-2.5 text-xs shadow-soft";

function CheckMatch() {
  return (
    <div className="flex w-full max-w-64 flex-col gap-2">
      <div className="rounded-lg bg-surface p-2.5 text-xs shadow-soft">
        <div className="flex items-baseline justify-between font-medium text-fg">
          <span>ATS match</span>
          <span>82%</span>
        </div>
        <div className="mt-1.5 h-1.5 rounded-full bg-surface-2">
          <div className="h-full rounded-full bg-accent" style={{ width: "82%" }} />
        </div>
      </div>
      <div className={NOTE}>
        <CircleCheck className="size-4 shrink-0 text-success" />
        <div>
          <p className="text-fg">Move your React project to the top.</p>
          <p className="text-fg-muted">From your resume</p>
        </div>
      </div>
      <div className={`${NOTE} border border-dashed border-line-strong`}>
        <CircleHelp className="size-4 shrink-0 text-accent" />
        <div>
          <p className="text-fg">The job asks for Docker.</p>
          <p className="text-fg-muted">Add it only if you have used it.</p>
        </div>
      </div>
    </div>
  );
}

function DownloadPdf() {
  return (
    <div className="flex items-center gap-6">
      <div className="flex aspect-page w-24 flex-col gap-1.5 rounded-md bg-surface p-2.5 shadow-soft">
        <span className="mx-auto block h-1.5 w-2/3 rounded-full bg-line-strong" />
        <span className="mx-auto mb-1 block h-1 w-1/2 rounded-full bg-line" />
        <span className="block h-1 w-1/3 rounded-full bg-accent" />
        <Lines widths={["w-full", "w-5/6", "w-full"]} />
        <span className="mt-1 block h-1 w-1/3 rounded-full bg-accent" />
        <Lines widths={["w-full", "w-2/3"]} />
      </div>
      <div className="flex flex-col items-center gap-2">
        <span className="grid size-14 place-items-center rounded-2xl bg-accent text-on-accent shadow-raised">
          <Download className="size-6" strokeWidth={2} />
        </span>
        <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-sky-fg shadow-soft">PDF</span>
      </div>
    </div>
  );
}

const ILLUSTRATIONS = {
  build: { Drawing: PickTemplate, tint: "bg-peach" },
  match: { Drawing: CheckMatch, tint: "bg-sage" },
  download: { Drawing: DownloadPdf, tint: "bg-sky" },
};

export default function HowItWorks({ className = "" }) {
  return (
    <section aria-labelledby="how-it-works" className={className}>
      <div className="mb-10 flex flex-col items-center gap-3 text-center">
        <h2 id="how-it-works" className="type-display text-balance text-fg">
          How it works
        </h2>
        <p className="max-w-xl text-lg text-balance text-fg-muted">Three steps from a blank page to a resume you can send.</p>
      </div>
      <ol className="grid gap-5 md:grid-cols-3">
        {STEPS.map((step, index) => {
          const { Drawing, tint } = ILLUSTRATIONS[step.id];
          return (
            <li key={step.id} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-soft">
              <div aria-hidden="true" className={`flex h-56 items-center justify-center px-6 ${tint}`}>
                <Drawing />
              </div>
              <div className="flex flex-col gap-2 p-7">
                <p className="type-eyebrow text-fg-muted uppercase">Step {index + 1}</p>
                <h3 className="font-title text-2xl font-medium text-balance text-fg">{step.title}</h3>
                <p className="type-body text-fg-muted">{step.text}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
