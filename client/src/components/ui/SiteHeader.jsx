import Wordmark from "./Wordmark";

// The top bar of every page (the AppShell and the sign-in pages): the two-tone wordmark, an
// optional nav beside it, and the actions at the far end; 4rem tall, sticky, a thin bottom border.
//   logoTo - where the wordmark links
//   nav    - shown right after the wordmark (the AppShell's main links)
//   children - the actions on the right (the dark mode toggle, Log in, the account menu)
export default function SiteHeader({ logoTo = "/", nav, children }) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-canvas">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:gap-6 sm:px-8">
        <Wordmark to={logoTo} />
        {nav}
        <div className="ml-auto flex items-center gap-1 sm:gap-2">{children}</div>
      </div>
    </header>
  );
}
