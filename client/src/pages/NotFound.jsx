import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import usePageTitle from "../hooks/usePageTitle";
import Button from "../components/ui/Button";
import ErrorScreen from "../components/ui/ErrorScreen";

// Shown for any URL that doesn't match a route: the big pale 404, one sentence, and the way back
// (the dashboard when logged in, else the home page)
export default function NotFound() {
  usePageTitle("Page not found");
  const { user } = useAuth();

  return (
    <ErrorScreen
      code="404"
      codeLabel="Error"
      title="This page doesn't exist"
      text="The link may be old, or the address mistyped. Everything you've saved is still where you left it."
      actions={
        <Button as={Link} to={user ? "/dashboard" : "/"} variant="primary" size="lg">
          {user ? "Back to your dashboard" : "Back to home"}
        </Button>
      }
    />
  );
}
