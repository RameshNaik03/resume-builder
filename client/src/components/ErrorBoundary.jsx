import { Component } from "react";
import { useAuth } from "../context/AuthContext";
import Button from "./ui/Button";
import ErrorScreen from "./ui/ErrorScreen";

// Shows a message instead of a blank page when a page crashes while rendering, or when its
// code can't be downloaded (pages are loaded when opened, see App.jsx: after a new deploy or
// on a bad connection that download can fail). App.jsx gives it a new key on every page
// change, so moving to another page clears the error.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Page crashed:", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    // A failed download of a page's code ("Failed to fetch dynamically imported module", etc.)
    const isLoadError = /dynamically imported module|Importing a module script failed|error loading dynamically/i.test(this.state.error.message ?? "");
    return <CrashScreen isLoadError={isLoadError} />;
  }
}

// The message, in the 404's style: the way back is the dashboard when logged in, else the home
// page (full page loads, so a broken page's state is gone); reloading is offered too
function CrashScreen({ isLoadError }) {
  const { user } = useAuth();
  return (
    <ErrorScreen
      role="alert"
      code="Oops"
      title={isLoadError ? "This page couldn't be loaded" : "Something went wrong"}
      text={
        isLoadError
          ? "Check your connection and reload. If the app was just updated, reloading gets the new version."
          : "An unexpected error stopped this page. Your saved resumes are safe; reload to try again."
      }
      actions={
        <>
          <Button as="a" href={user ? "/dashboard" : "/"} variant="primary" size="lg">
            {user ? "Back to your dashboard" : "Back to home"}
          </Button>
          <Button variant="secondary" size="lg" onClick={() => window.location.reload()}>
            Reload the page
          </Button>
        </>
      }
    />
  );
}
