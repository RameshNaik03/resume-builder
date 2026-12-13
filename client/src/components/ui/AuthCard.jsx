import { Alert, Card } from "./Display";

// One entry page's card (log in, sign up, forgot and reset password, confirm email): a
// left-aligned bold title, one muted line under it, an error from the server (if any), the
// form (or the result), and a line under the card (e.g. "Don't have an account? Sign up").
//   aside - shown beside the card from 1024px, under it on smaller screens (the log in and sign
//           up pages' FactsPanel); without it the card is centred, at most 440px wide
export default function AuthCard({ title, description, error, footer, aside, children }) {
  const card = (
    <div className="w-full">
      <Card padding="none" className="p-6 sm:p-8">
        <h1 className="type-h1 text-fg">{title}</h1>
        {description && <div className="mt-2 type-body text-fg-muted">{description}</div>}
        {error && (
          <div className="mt-5">
            <Alert tone="danger">{error}</Alert>
          </div>
        )}
        {children && <div className="mt-6">{children}</div>}
      </Card>
      {footer && <p className="mt-6 type-body text-fg-muted">{footer}</p>}
    </div>
  );
  if (!aside) return <div className="mx-auto w-full max-w-110">{card}</div>;
  return (
    <div className="mx-auto grid w-full max-w-110 gap-8 lg:max-w-5xl lg:grid-cols-2 lg:gap-16">
      {card}
      {aside}
    </div>
  );
}
