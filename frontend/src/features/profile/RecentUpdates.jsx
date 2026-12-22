import { useId, useRef } from "react";
import { Link } from "react-router-dom";

import {
  EmptyState,
  ErrorState,
  LoadingState,
  PosterRowSkeleton,
} from "../../components/common/StateBlocks";
import LastUpdateItem from "./LastUpdateItem";
import useProfileAnimeList from "./useProfileAnimeList";

const LIMIT = 3;
const MAX_AGE_MS = 60_000;

// Mounted only while the drawer is open, so nothing is fetched before that.
function RecentUpdates({ username, onNavigate }) {
  const titleId = useId();
  const titleRef = useRef(null);
  const { loading, items, error, retry } = useProfileAnimeList(username, true, {
    limit: LIMIT,
    maxAge: MAX_AGE_MS,
  });

  // The Retry button disappears, so keep focus inside the drawer.
  const handleRetry = () => {
    titleRef.current?.focus();
    retry();
  };

  let content;

  if (loading) {
    content = (
      <LoadingState label="Loading recent updates">
        <ul className="flex flex-col gap-2">
          {Array.from({ length: LIMIT }, (_, index) => (
            <PosterRowSkeleton key={index} lines={["h-4 w-4/5", "h-3 w-1/2"]} />
          ))}
        </ul>
      </LoadingState>
    );
  } else if (error) {
    content = (
      <ErrorState
        error={error}
        noun="Recent updates"
        onRetry={handleRetry}
        className="px-3"
      />
    );
  } else if (items.length === 0) {
    content = (
      <EmptyState
        message="No updates yet."
        actionTo="/"
        actionLabel="Browse anime"
        onAction={onNavigate}
        className="px-3"
      />
    );
  } else {
    content = (
      <>
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <LastUpdateItem
              key={item.anim_id}
              item={item}
              compact
              onClick={onNavigate}
            />
          ))}
        </ul>
        <Link
          to={`/u/${encodeURIComponent(username)}/list`}
          onClick={onNavigate}
          className="mt-1 inline-flex min-h-11 items-center px-3 text-sm text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          View all
        </Link>
      </>
    );
  }

  return (
    <section
      aria-labelledby={titleId}
      className="shrink-0 border-t border-border p-3"
    >
      <h2
        id={titleId}
        ref={titleRef}
        tabIndex={-1}
        className="mb-2 px-3 text-xs font-medium text-muted"
      >
        Recent updates
      </h2>
      {content}
    </section>
  );
}

export default RecentUpdates;
