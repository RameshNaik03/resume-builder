import { Loader2 } from "lucide-react";

// The app's button, in the landing page's look.
//   variant - "primary" (one per view: the main action; solid blue, bold), "secondary" (white with
//             a grey border), "ghost" (toolbars), "ghostDanger" (a quiet remove icon in a list row),
//             "danger" (destructive, after a confirmation), "link" (an inline text action: bold,
//             underlined, like the landing's "Check an existing resume →")
//   size    - "sm" (32px: cards, toolbars), "md" (36px: default), "lg" (44px: page actions)
//   icon    - a lucide icon component shown before the label; iconOnly needs an aria-label
//   loading - shows a spinner and disables the button
// Renders a <button>, or the `as` element (e.g. Link) with the same look.

// The text link's look, for plain <a>/<Link> elements that aren't buttons (e.g. links in a nav)
export const TEXT_LINK =
  "rounded-sm font-bold text-fg underline decoration-2 underline-offset-4 transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const BASE =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0";
// Each variant sets its own font weight (two weights in one class list would conflict)
const VARIANTS = {
  primary: "rounded-control bg-accent font-bold text-on-accent hover:bg-accent-strong",
  secondary: "rounded-control border border-line-strong bg-surface font-medium text-fg hover:border-fg-subtle hover:bg-surface-2",
  ghost: "rounded-control font-medium text-fg-muted hover:bg-surface-2 hover:text-fg",
  ghostDanger: "rounded-control font-medium text-fg-muted hover:bg-danger-soft hover:text-danger", // A quiet remove / delete icon in a row
  danger: "rounded-control border border-danger/30 bg-surface font-medium text-danger hover:bg-danger-soft",
  link: `${TEXT_LINK} [&_svg]:size-4`,
};
const SIZES = {
  sm: "h-8 px-3 text-[0.8125rem] [&_svg]:size-3.5",
  md: "h-9 px-4 text-sm [&_svg]:size-4",
  lg: "h-11 px-5 text-[0.9375rem] [&_svg]:size-4",
};
// Square, instead of the size's padding (both would conflict)
const ICON_ONLY = { sm: "size-8 [&_svg]:size-3.5", md: "size-9 [&_svg]:size-4", lg: "size-11 [&_svg]:size-4" };

export default function Button({ as: Element = "button", variant = "secondary", size = "md", icon: Icon, iconOnly = false, loading = false, className = "", children, ...props }) {
  const sizing = variant === "link" ? "" : iconOnly ? ICON_ONLY[size] : SIZES[size];
  const classes = [BASE, VARIANTS[variant], sizing, className].join(" ");
  const buttonProps = Element === "button" ? { type: "button", disabled: loading || props.disabled } : {};
  return (
    <Element className={classes} aria-busy={loading || undefined} {...buttonProps} {...props}>
      {loading ? <Loader2 className="animate-spin" aria-hidden="true" /> : Icon && <Icon aria-hidden="true" />}
      {!iconOnly && children}
    </Element>
  );
}
