import Button from "./Button";
import Card from "./Card";
import Skeleton from "./Skeleton";
import { Link } from "react-router-dom";
import cx from "../../utils/cx";
import { SERVER_WAKING_MESSAGE } from "../../services/api";

// Loading: the caller passes skeleton children (same height as real items).
export function LoadingState({ label, className = "", children }) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

// One 72px poster row (same size as the real list items).
export function PosterRowSkeleton({ lines = ["h-4 w-4/5"] }) {
  return (
    <li className="flex min-h-18 overflow-hidden rounded-md border border-border bg-canvas">
      <div className="h-18 w-12 shrink-0 bg-border/60" />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 px-3 py-1.5">
        {lines.map((line) => (
          <Skeleton key={line} className={line} />
        ))}
      </div>
    </li>
  );
}

// Empty: no role. The caller decides owner vs visitor (message, action).
// Signature EmptyState
export function EmptyState({
  message,
  actionTo,
  actionLabel,
  onAction,
  className = "",
}) {
  // Tambahkan prop pada <Link>
  return (
    <div className={className}>
      <p className="text-sm text-muted">{message}</p>
      {actionTo && (
        <Link
          to={actionTo}
          onClick={onAction}
          className="mt-1 inline-flex min-h-11 items-center text-sm text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

/*
 * Load error. `error` = { status, message } (see toLoadError); `message`
 * (string) overrides the mapping. 403: message only, no Retry.
 * 429: server message + Retry. status null: network message + Retry.
 * Anything else (404 too): generic message + Retry.
 */
export function ErrorState({
  error = null,
  message,
  noun = "Data",
  forbiddenMessage = "This profile is private.",
  onRetry,
  variant = "inline",
  className,
}) {
  const forbidden = !message && error?.status === 403;
  let text = message ?? `${noun} can't be loaded right now. Try again later.`;

  if (forbidden) {
    text = forbiddenMessage;
  } else if (!message && error?.status === 429) {
    text = error.message ?? "Too many requests. Try again later.";
  } else if (!message && error?.message === SERVER_WAKING_MESSAGE) {
    text = SERVER_WAKING_MESSAGE;
  } else if (!message && error?.status === null) {
    text = "Can't reach the server. Check your internet connection.";
  }

  const isCard = variant === "card";
  const retry =
    !forbidden && onRetry ? (
      <div className={isCard ? "mt-4" : "mt-3"}>
        <Button onClick={onRetry}>Retry</Button>
      </div>
    ) : null;

  if (isCard) {
    return (
      <Card role="alert" className={cx("p-6 text-center", className)}>
        <p className="text-sm text-muted">{text}</p>
        {retry}
      </Card>
    );
  }

  return (
    <div role="alert" className={className ?? "mt-3"}>
      <p className="text-sm text-muted">{text}</p>
      {retry}
    </div>
  );
}
