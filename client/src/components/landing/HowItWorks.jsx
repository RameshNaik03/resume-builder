import { STEPS } from "./landingSamples";
import { HandNote, ShotFrame } from "./Drawn";

// The landing page's "How it works": a left-aligned heading, then three rows that alternate
// sides (text / screenshot, screenshot / text, text / screenshot; stacked on phones, text
// first). Each has a big pale number (decoration: the list itself is numbered for screen
// readers), its title and text, and a real screenshot of the app (loaded lazily). The text is in
// landingSamples.js.
export default function HowItWorks({ className = "" }) {
  return (
    <section id="how-it-works" aria-labelledby="how-it-works-heading" className={`scroll-mt-20 ${className}`}>
      <div className="mb-14 flex max-w-2xl flex-col gap-3">
        <h2 id="how-it-works-heading" className="type-human-display text-fg">
          How it works
        </h2>
        <p className="text-lg text-fg-muted">Three steps, from a blank page to a PDF you can send.</p>
      </div>
      <ol className="flex flex-col gap-20 lg:gap-28">
        {STEPS.map((step, index) => (
          <li key={step.id} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className="flex flex-col gap-3">
              <p aria-hidden="true" className="text-7xl leading-none font-bold tracking-heading text-numeral">
                {String(index + 1).padStart(2, "0")}
              </p>
              <h3 className="text-2xl font-bold tracking-heading text-balance text-fg">{step.title}</h3>
              <p className="text-lg leading-relaxed text-fg-muted">{step.text}</p>
              {step.emphasis && <p className="text-lg font-bold text-fg">{step.emphasis}</p>}
            </div>
            <figure className={`flex flex-col ${index % 2 === 1 ? "lg:order-first" : ""}`}>
              <ShotFrame>
                <img src={step.image.src} width={step.image.width} height={step.image.height} alt={step.image.alt} loading="lazy" decoding="async" className="h-auto w-full rounded-lg border border-line shadow-soft" />
              </ShotFrame>
              {step.note && <HandNote className="mt-1 mr-4 self-end">{step.note}</HandNote>}
            </figure>
          </li>
        ))}
      </ol>
    </section>
  );
}
