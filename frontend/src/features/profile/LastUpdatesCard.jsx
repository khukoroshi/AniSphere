import { Link } from "react-router-dom";
import Card from "../../components/common/Card";
import LastUpdateItem from "./LastUpdateItem";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PosterRowSkeleton,
} from "../../components/common/StateBlocks";

const LIMIT = 5;
const LIST = "mt-3 space-y-2";
const EMPTY_SELF =
  "Nothing here yet. Add an anime to your list and it will show up here.";
const UPDATE_LINES = ["h-4 w-4/5", "h-3 w-3/5"];

function UpdatesSkeleton() {
  return (
    <LoadingState label="Loading anime updates…">
      <ul aria-hidden="true" className={LIST}>
        {Array.from({ length: LIMIT }, (_, index) => (
          <PosterRowSkeleton key={index} lines={UPDATE_LINES} />
        ))}
      </ul>
    </LoadingState>
  );
}

function UpdatesBody({ updates, isSelf }) {
  const { items, loading, error, retry } = updates;

  if (loading) return <UpdatesSkeleton />;
  if (error) {
    return <ErrorState error={error} noun="Anime updates" onRetry={retry} />;
  }
  if (items.length === 0) {
    return (
      <EmptyState
        className="mt-3"
        message={isSelf ? EMPTY_SELF : "No anime updates yet."}
        actionTo={isSelf ? "/" : undefined}
        actionLabel="Browse anime"
      />
    );
  }

  return (
    <ul className={LIST}>
      {items.map((item) => (
        <LastUpdateItem key={item.anim_id} item={item} />
      ))}
    </ul>
  );
}

function LastUpdatesCard({ updates, username, isSelf }) {
  const showViewAll =
    !updates.loading && !updates.error && updates.total > LIMIT;

  return (
    <Card
      as="section"
      aria-labelledby="last-updates-heading"
      className="p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 id="last-updates-heading" className="text-base font-semibold">
          Last anime updates
        </h3>
        {showViewAll && (
          <Link
            to={`/u/${encodeURIComponent(username)}/list`}
            className="inline-flex min-h-11 items-center text-sm text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            View all
          </Link>
        )}
      </div>
      <UpdatesBody updates={updates} isSelf={isSelf} />
    </Card>
  );
}

export default LastUpdatesCard;
