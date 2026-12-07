import { useState } from "react";
import { Check } from "lucide-react";
import Button from "../ui/Button";
import { Badge } from "../ui/Display";
import { Field, Textarea } from "../ui/Form";
import { fitTone } from "../ats/atsHelpers";
import { PRESETS, analyzeJob, matchPercent, wordCount } from "./landingSamples";
import { SkillGapRow } from "./Toggles";

// "Paste any job description": which of its skills the sample resume shows, live as you type.
// Runs in the browser on the sample data (landingSamples.js): nothing is sent anywhere.
// headingRef: the section's heading (the hero's "Test it against a job" moves focus to it)
export default function JobSandbox({ headingRef }) {
  const [text, setText] = useState(PRESETS[0].text);
  const [answers, setAnswers] = useState({});

  const { matched, missing } = analyzeJob(text);
  const found = matched.length + missing.length;
  const confirmed = missing.filter((skill) => answers[skill] === "yes").length;
  const percent = matchPercent(matched.length, missing.length, confirmed);
  const fit = found ? fitTone(percent) : { label: "Add a job", tone: "neutral" };
  const words = wordCount(text);

  return (
    <section id="sandbox" aria-labelledby="sandbox-title" className="scroll-mt-20">
      <div className="flex flex-col gap-6 rounded-2xl border border-line bg-surface p-5 shadow-soft sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex max-w-xl flex-col gap-2">
            <span className="self-start rounded-full bg-sky px-3 py-1 type-small font-medium text-sky-fg">Try it · job sandbox</span>
            <h2 id="sandbox-title" ref={headingRef} tabIndex={-1} className="type-h1 text-fg outline-none">
              Paste any job description
            </h2>
            <p className="type-body text-fg-muted">See which of its skills the sample resume already shows, live as you type.</p>
          </div>
          <div role="group" aria-label="Sample job descriptions" className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <Button key={preset.id} aria-pressed={text === preset.text} onClick={() => setText(preset.text)} className="pointer-coarse:h-11 aria-pressed:border-accent aria-pressed:bg-accent-soft">
                {preset.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="grid gap-7 lg:grid-cols-2">
          <Field label="Job description" aside={<span className="type-small text-fg-muted tabular-nums">{words === 1 ? "1 word" : `${words} words`}</span>}>
            {(props) => <Textarea {...props} rows={9} value={text} onChange={(event) => setText(event.target.value)} className="resize-y bg-canvas" />}
          </Field>

          <div className="flex min-w-0 flex-col gap-4 rounded-xl border border-line bg-canvas p-5" data-testid="sandbox-result">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="type-small text-fg-muted">Skills the resume shows</p>
                <p className="font-title text-5xl leading-tight text-fg tabular-nums" data-testid="sandbox-percent">
                  {found ? `${percent}%` : "–"}
                </p>
              </div>
              <Badge tone={fit.tone}>{fit.label}</Badge>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-line" aria-hidden="true">
              <div className="h-full rounded-full bg-accent transition-all motion-reduce:transition-none" style={{ width: `${percent}%` }} />
            </div>

            <div className="flex flex-col gap-1.5">
              <h3 className="type-small font-semibold text-success">Shown in the resume</h3>
              {matched.length ? (
                <ul className="flex flex-wrap gap-1.5" data-testid="sandbox-matched">
                  {matched.map((skill) => (
                    <li key={skill} className="inline-flex items-center gap-1 rounded-md bg-highlight px-2.5 py-1 type-small text-highlight-fg">
                      <Check className="size-3.5" aria-hidden="true" />
                      {skill}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="type-small text-fg-muted">No matching skills found yet.</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <h3 className="type-small font-semibold text-peach-fg">Not in the resume: do you have it?</h3>
              {missing.length ? (
                <ul className="flex flex-col gap-2" data-testid="sandbox-missing">
                  {missing.map((skill) => (
                    <SkillGapRow key={skill} skill={skill} answer={answers[skill]} onAnswer={(value) => setAnswers((current) => ({ ...current, [skill]: value }))} className="bg-surface" />
                  ))}
                </ul>
              ) : (
                <p className="type-small text-fg-muted">{found ? "Every skill found is already in the resume." : "Type or paste a job description."}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
