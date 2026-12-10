// A landing section's heading: a small uppercase label in the brand colour, the h2 and a line
// below it, centred. The label repeats the heading's words, so it is hidden from screen readers
// (they would hear the section's name twice).
export default function SectionHeading({ id, label, title, subtitle }) {
  return (
    <div className="mb-12 flex flex-col items-center gap-3 text-center">
      <p aria-hidden="true" className="type-eyebrow font-bold tracking-widest text-brand-ink uppercase">
        {label}
      </p>
      <h2 id={id} className="type-landing-display text-balance text-fg">
        {title}
      </h2>
      <p className="max-w-xl text-lg text-balance text-fg-muted">{subtitle}</p>
    </div>
  );
}
