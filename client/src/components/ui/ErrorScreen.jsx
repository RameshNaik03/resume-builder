// A whole-page message for when there's nothing to show (the 404, a page that crashed): a big
// pale code like the landing page's step numbers, the title, one sentence and the actions
// (one primary).
//   code  - the big text ("404"; optional); codeLabel - what screen readers hear before it ("Error")
export default function ErrorScreen({ code, codeLabel, title, text, actions, ...props }) {
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-16 text-center sm:px-8 sm:py-24" {...props}>
      {code && (
        <p className="mb-8 text-8xl leading-none font-bold tracking-heading text-numeral sm:text-9xl">
          {codeLabel && <span className="sr-only">{codeLabel} </span>}
          {code}
        </p>
      )}
      <h1 className="type-h1 text-balance text-fg">{title}</h1>
      {text && <p className="mt-3 type-body text-fg-muted">{text}</p>}
      <div className="mt-8 flex flex-wrap justify-center gap-3">{actions}</div>
    </div>
  );
}
