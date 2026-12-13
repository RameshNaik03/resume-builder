import { useSyncExternalStore } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Moon, Sun } from "lucide-react";
import { getTheme, setTheme, subscribe } from "../../utils/theme";
import ErrorBoundary from "../ErrorBoundary";
import Button from "./Button";
import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";

// The frame of the sign-in pages (log in, sign up, forgot and reset password): the landing
// page's header (the wordmark and the dark mode toggle, no navigation) and footer, and the page
// in between. Each page draws its card with AuthCard: two columns with a facts panel (log in,
// sign up) or one centred card.
export default function AuthLayout() {
  const { pathname } = useLocation();
  const theme = useSyncExternalStore(subscribe, getTheme);
  const isDark = theme === "dark";

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-fg">
      <SiteHeader>
        <Button variant="ghost" iconOnly icon={isDark ? Sun : Moon} aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"} title={isDark ? "Light mode" : "Dark mode"} onClick={() => setTheme(isDark ? "light" : "dark")} />
      </SiteHeader>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-8 sm:py-16">
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <SiteFooter />
    </div>
  );
}
