import { CLASSIC_PALETTE as palette, SAMPLE_RESUME as resume } from "./landingSamples";

// The landing page's static sample resume, in the Classic template's style and palette (centred
// header, caps headings over a hairline). A light drawing rather than the template engine, so
// the first page stays small. The sheet is paper: white in both themes, like the PDF. Its
// headings are styled text, not page headings.

function Heading({ children }) {
  return (
    <p className="mt-4 mb-1.5 border-b pb-1 text-xs font-semibold tracking-wide uppercase" style={{ color: palette.accent, borderColor: palette.line }}>
      {children}
    </p>
  );
}

export default function SampleResume() {
  return (
    <article aria-label="Sample resume" className="light paper relative w-full max-w-md rounded-xl px-6 py-7 text-xs leading-relaxed sm:px-8" style={{ color: palette.text }}>
      <header className="text-center">
        <p className="font-title text-3xl">{resume.name}</p>
        <p className="mt-0.5 text-sm" style={{ color: palette.muted }}>
          {resume.headline}
        </p>
        <p className="mt-1" style={{ color: palette.muted }}>
          {resume.contact}
        </p>
      </header>

      <Heading>Summary</Heading>
      <p>{resume.summary}</p>

      <Heading>Experience</Heading>
      {resume.jobs.map((job) => (
        <div key={job.company} className="mb-2.5 last:mb-0">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <strong className="font-semibold">
              {job.title} · {job.company}
            </strong>
            <span style={{ color: palette.muted }}>{job.dates}</span>
          </div>
          <ul className="mt-0.5 space-y-0.5">
            {job.bullets.map((bullet) => (
              <li key={bullet} className="flex gap-1.5">
                <span aria-hidden="true">•</span>
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <Heading>Skills</Heading>
      <p>{resume.skills.join(", ")}</p>
    </article>
  );
}
