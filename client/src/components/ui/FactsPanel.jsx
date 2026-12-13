import { useId } from "react";

// A calm panel of short facts beside a form (the log in and sign up pages): the subtle wash, a
// thin border, a blue dot before each fact like the landing page's fact strip. No pictures.
//   title - the panel's heading; facts - short strings
export default function FactsPanel({ title, facts }) {
  const headingId = useId();
  return (
    <aside aria-labelledby={headingId} className="flex flex-col justify-center rounded-xl border border-line bg-wash p-6 sm:p-8 lg:p-10">
      <h2 id={headingId} className="type-h3 text-fg">
        {title}
      </h2>
      <ul className="mt-5 flex flex-col gap-4">
        {facts.map((fact) => (
          <li key={fact} className="flex items-start gap-3 type-body text-fg">
            <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" />
            {fact}
          </li>
        ))}
      </ul>
    </aside>
  );
}
