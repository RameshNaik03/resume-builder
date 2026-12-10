import { Link } from "react-router-dom";
import { FileText } from "lucide-react";

// The ResumeCraft logo. One logo everywhere (the AppShell, the landing page, the sign-in pages).
//   to      - where it links (home by default)
//   size    - "md" (the top bar) or "lg" (above the sign-in card, the footer)
//   variant - "quiet" (the name set in the title serif, nothing else) or "brand" (the landing
//             page: a small gradient tile with a document icon, then the name in bold sans)
const SIZES = { md: "text-xl", lg: "text-2xl" };
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";

export default function Wordmark({ to = "/", size = "md", variant = "quiet", className = "" }) {
  if (variant === "brand") {
    return (
      <Link to={to} className={`flex shrink-0 items-center gap-2 rounded-md text-base font-bold sm:text-lg tracking-heading text-fg ${FOCUS} ${className}`}>
        <span aria-hidden="true" className="grid size-8 place-items-center rounded-lg bg-brand text-on-brand shadow-brand">
          <FileText className="size-4.5" strokeWidth={2.2} />
        </span>
        ResumeCraft
      </Link>
    );
  }
  return (
    <Link to={to} className={`shrink-0 rounded-sm font-title font-medium text-fg ${FOCUS} ${SIZES[size]} ${className}`}>
      ResumeCraft
    </Link>
  );
}
