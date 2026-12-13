// The footer at the bottom of every page (the AppShell and the sign-in pages): a thin line, the
// © line and the tagline, in the page's width.
const YEAR = new Date().getFullYear();

export default function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-6xl px-4 sm:px-8">
      <div className="flex flex-col gap-2 border-t border-line pt-6 pb-10 sm:flex-row sm:items-baseline sm:justify-between">
        <p className="type-small text-fg-muted">© {YEAR} ResumeCraft · made in Berlin by Ramesh Naik Pathlavath</p>
        <p className="type-small text-fg-muted">Clear, honest resumes, ready to send.</p>
      </div>
    </footer>
  );
}
