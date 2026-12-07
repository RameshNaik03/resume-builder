import { MASTER, keywordParts } from "./landingSamples";

// A light, readable version of three real templates for the landing page's workbench (the full
// template engine draws an A4 page, too small to read here and too heavy for the first page).
// The templates and their palettes: SAMPLE_TEMPLATES in landingSamples.js. The sheet is paper:
// white and light in both themes, like the PDF. Its headings are styled text, not page headings.

// Text with the job's [[keywords]] highlighted (only the tailored view has them)
function Marked({ text }) {
  return keywordParts(text).map((part, index) =>
    part.keyword ? (
      <mark key={index} className="rounded-sm bg-highlight px-0.5 text-highlight-fg">
        {part.text}
      </mark>
    ) : (
      part.text
    )
  );
}

function Heading({ template, children }) {
  const { accent, line } = template.palette;
  if (template.id === "modern-line") {
    return (
      <p className="mt-4 mb-1.5 border-l-3 pl-2 text-xs font-semibold tracking-wide uppercase" style={{ color: accent, borderColor: accent }}>
        {children}
      </p>
    );
  }
  return (
    <p
      className={`mt-4 mb-1.5 border-b pb-1 ${template.serif ? "font-title text-base font-medium" : "text-xs font-semibold tracking-wide uppercase"}`}
      style={{ color: accent, borderColor: line }}
    >
      {children}
    </p>
  );
}

// resume: from resumeFor() in landingSamples.js
export default function SampleResume({ resume, template, label }) {
  const { accent, text, muted } = template.palette;
  const modern = template.id === "modern-line";
  return (
    <article aria-label={label} className="light paper rounded-xl px-5 py-6 text-xs leading-relaxed sm:px-8" style={{ color: text }}>
      <header className={template.center ? "text-center" : "border-b-2 pb-3"} style={modern ? { borderColor: accent } : undefined}>
        <p className={template.serif ? "font-title text-3xl font-medium" : "text-2xl font-bold tracking-tight"} style={template.serif ? { color: accent } : undefined}>
          {MASTER.name}
        </p>
        <p className={`mt-0.5 text-sm ${template.serif ? "italic" : ""}`} style={{ color: modern ? accent : muted }}>
          {MASTER.headline}
        </p>
        <p className="mt-1" style={{ color: muted }}>
          {MASTER.contact}
        </p>
      </header>

      <Heading template={template}>Summary</Heading>
      <p>
        <Marked text={resume.summary} />
      </p>

      <Heading template={template}>Experience</Heading>
      {resume.jobs.map((job) => (
        <div key={job.id} className="mb-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <strong className="font-semibold">
              {job.title} · {job.company}
            </strong>
            <span style={{ color: muted }}>{job.dates}</span>
          </div>
          <ul className="mt-0.5 space-y-0.5">
            {job.bullets.map((bullet) => (
              <li key={bullet} className="flex gap-1.5">
                <span aria-hidden="true">•</span>
                <span>
                  <Marked text={bullet} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <Heading template={template}>Skills</Heading>
      <p>
        {resume.skills.map((skill, index) => (
          <span key={skill.name}>
            {skill.keyword ? <mark className="rounded-sm bg-highlight px-0.5 text-highlight-fg">{skill.name}</mark> : skill.name}
            {index < resume.skills.length - 1 && ", "}
          </span>
        ))}
      </p>
    </article>
  );
}
