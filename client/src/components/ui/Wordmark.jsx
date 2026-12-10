import { Link } from "react-router-dom";

// The ResumeCraft logo. One logo everywhere (the AppShell, the landing page, the sign-in pages).
//   to      - where it links (home by default)
//   size    - "md" (the top bar) or "lg" (above the sign-in card, the footer)
//   variant - "quiet" (the name set in the title serif) or "human" (the landing page: bold
//             sans, "Craft" in the accent blue)
const SIZES = { md: "text-xl", lg: "text-2xl" };
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";

export default function Wordmark({ to = "/", size = "md", variant = "quiet", className = "" }) {
  if (variant === "human") {
    return (
      <Link to={to} className={`shrink-0 rounded-sm font-bold tracking-heading text-fg ${FOCUS} ${SIZES[size]} ${className}`}>
        Resume<span className="text-accent">Craft</span>
      </Link>
    );
  }
  return (
    <Link to={to} className={`shrink-0 rounded-sm font-title font-medium text-fg ${FOCUS} ${SIZES[size]} ${className}`}>
      ResumeCraft
    </Link>
  );
}
