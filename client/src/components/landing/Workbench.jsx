import { useState } from "react";
import { Badge } from "../ui/Display";
import { fitTone } from "../ats/atsHelpers";
import { ROLES, SAMPLE_TEMPLATES, matchPercent, resumeFor } from "./landingSamples";
import { PressButton, SkillGapRow } from "./Toggles";
import SampleResume from "./SampleResume";
import AtsXray from "./AtsXray";

// The landing page's hero demo: pick a target job and a view.
//   Master resume - the sample resume, the only source of facts
//   Tailored      - the same facts reordered and reworded for the job, its keywords highlighted,
//                   what changed, the match, and the job's skills the resume doesn't show (asked
//                   about, never added)
//   ATS X-ray     - what a recruiter sees vs what an ATS reads
// All sample data: landingSamples.js. Nothing is sent anywhere.
const VIEWS = [
  { id: "master", label: "Master", more: " resume", dot: "bg-fg-subtle" },
  { id: "tailored", label: "Tailored", dot: "bg-success" },
  { id: "xray", label: "ATS X-ray", dot: "bg-warning" },
];

export default function Workbench() {
  const [roleId, setRoleId] = useState(ROLES[0].id);
  const [view, setView] = useState("tailored");
  const [templateId, setTemplateId] = useState(SAMPLE_TEMPLATES[0].id);
  // "I have this" / "Not yet", per job and skill: { "pagemint:Docker": "yes" }
  const [answers, setAnswers] = useState({});

  const role = ROLES.find((entry) => entry.id === roleId);
  const template = SAMPLE_TEMPLATES.find((entry) => entry.id === templateId);
  const tailored = view === "tailored";
  const confirmed = role.gaps.filter((skill) => answers[`${role.id}:${skill}`] === "yes").length;
  const percent = matchPercent(role.matched.length, role.gaps.length, confirmed);
  const fit = fitTone(percent);

  // Picking a job from the master view shows its tailored version
  const pickRole = (id) => {
    setRoleId(id);
    if (view === "master") setView("tailored");
  };

  return (
    <div className="relative flex flex-col gap-3.5" data-testid="workbench">
      <div className="flex flex-col gap-2.5 rounded-2xl border border-line bg-surface-2 p-3">
        <div role="group" aria-labelledby="target-job-label" className="flex flex-wrap items-center gap-1.5">
          <span id="target-job-label" className="pr-1 type-small text-fg-muted">
            Target job:
          </span>
          {ROLES.map((entry) => (
            <PressButton key={entry.id} pressed={entry.id === roleId} onClick={() => pickRole(entry.id)}>
              {entry.label}
            </PressButton>
          ))}
        </div>
        <div role="group" aria-label="View" className="grid grid-cols-3 gap-1 rounded-lg bg-line p-1">
          {VIEWS.map((entry) => (
            <PressButton key={entry.id} look="segment" pressed={view === entry.id} onClick={() => setView(entry.id)} className="justify-center text-center">
              <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${entry.dot}`} />
              <span>
                {entry.label}
                {/* "Master resume" is "Master" on phones, so the three tabs fit on one line */}
                {entry.more && <span className="max-sm:hidden">{entry.more}</span>}
              </span>
            </PressButton>
          ))}
        </div>
      </div>

      {view === "xray" ? (
        <AtsXray />
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div role="group" aria-labelledby="template-label" className="flex flex-wrap items-center gap-1.5">
              <span id="template-label" className="type-small text-fg-muted">
                Template:
              </span>
              {SAMPLE_TEMPLATES.map((entry) => (
                <PressButton key={entry.id} look="outline" pressed={entry.id === templateId} onClick={() => setTemplateId(entry.id)}>
                  <span aria-hidden="true" className="size-2.5 rounded-full" style={{ backgroundColor: entry.palette.accent }} />
                  {entry.label}
                </PressButton>
              ))}
            </div>
            {tailored ? (
              <span aria-live="polite" data-testid="match-chip">
                <Badge tone={fit.tone}>
                  {percent}% match · {fit.label}
                </Badge>
              </span>
            ) : (
              <span className="type-small text-fg-muted">Your master resume: the only source of facts</span>
            )}
          </div>

          <SampleResume
            resume={resumeFor(role.id, tailored)}
            template={template}
            label={tailored ? `Sample resume tailored for ${role.company}, in the ${template.label} template` : `Sample master resume, in the ${template.label} template`}
          />

          {tailored && (
            <section aria-labelledby="what-changed" className="flex flex-col gap-2.5 rounded-xl border border-line bg-surface p-4 shadow-soft">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="what-changed" className="type-label text-fg">
                  What changed for {role.company}
                </h2>
                <span className="type-small font-semibold text-success">Nothing new was added</span>
              </div>
              <ul className="list-disc space-y-1 pl-5 type-small text-fg-muted marker:text-fg-subtle">
                {role.changes.map((change) => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
              <div className="flex flex-col gap-2 border-t border-line pt-3">
                <p className="type-small text-fg-muted">The job also asks for these. They're not in your resume, so they aren't added. Do you have them?</p>
                <ul className="flex flex-col gap-2" data-testid="role-gaps">
                  {role.gaps.map((skill) => {
                    const key = `${role.id}:${skill}`;
                    return <SkillGapRow key={key} skill={skill} answer={answers[key]} onAnswer={(value) => setAnswers((current) => ({ ...current, [key]: value }))} />;
                  })}
                </ul>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
