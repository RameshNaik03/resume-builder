import { Link } from "react-router-dom";

// The ResumeCraft logo, one everywhere (the AppShell, the sign-in pages, the footer): bold sans,
// "Craft" in the accent blue.
//   to   - where it links (home by default)
//   size - "md" (the top bar) or "lg" (above the sign-in card)
const SIZES = { md: "text-xl", lg: "text-2xl" };

export default function Wordmark({ to = "/", size = "md", className = "" }) {
  return (
    <Link
      to={to}
      className={`shrink-0 rounded-sm font-bold tracking-heading text-fg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent ${SIZES[size]} ${className}`}
    >
      Resume<span className="text-accent">Craft</span>
    </Link>
  );
}
