import { Link } from "react-router-dom";
import Badge from "../../components/common/Badge";
import Card from "../../components/common/Card";
import {
  ArrowDown,
  ArrowUp,
  Repeat,
  Star,
} from "../../components/common/icons";
import { watchStatus } from "../../utils/animeLabels";
import cx from "../../utils/cx";
import { formatIsoDate } from "../../utils/formatDate";
import { Progress } from "./MyListParts";
import { SORT_OPTIONS } from "./sortAnime";

// Presentation shared by MyList (owner) and the public list (read-only).
// Anything with actions or notes editing stays in the callers.

export function SortHeader({
  label,
  column,
  sort,
  dir,
  onSort,
  ariaLabel,
  center = false,
}) {
  const active = sort === column;
  const ariaSort = active
    ? dir === "asc"
      ? "ascending"
      : "descending"
    : "none";
  const Icon = dir === "asc" ? ArrowUp : ArrowDown;

  return (
    <th
      scope="col"
      aria-sort={ariaSort}
      className={cx(
        "px-3 py-1 font-semibold",
        center ? "w-16 text-center" : "text-left",
      )}
    >
      <button
        type="button"
        onClick={() => onSort(column)}
        aria-label={ariaLabel}
        title={ariaLabel}
        className={cx(
          "inline-flex min-h-11 items-center gap-1 rounded-md px-1 hover:text-accent",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          active ? "text-fg" : "text-muted",
        )}
      >
        {label}
        {active && <Icon size={14} aria-hidden="true" />}
      </button>
    </th>
  );
}

// Card + table + caption + sortable header. Rows go in as children.
export function ListTable({ caption, sort, dir, onSort, children }) {
  const sortLabel =
    SORT_OPTIONS.find((option) => option.value === sort)?.label ?? "Added";
  const header = { sort, dir, onSort };

  return (
    <Card className="hidden overflow-hidden lg:block">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">
            {`${caption}, sorted by ${sortLabel}, ${dir === "asc" ? "ascending" : "descending"}`}
          </caption>
          <thead>
            <tr className="border-b border-border">
              {/* "#" has no sort of its own, so it sorts by status. */}
              <SortHeader
                label="#"
                column="status"
                ariaLabel="Sort by status"
                center
                {...header}
              />
              <th scope="col" className="w-20 px-3 py-1">
                <span className="sr-only">Poster</span>
              </th>
              <SortHeader label="Title" column="title" {...header} />
              <SortHeader label="Score" column="score" {...header} />
              <SortHeader label="Type" column="type" {...header} />
              <SortHeader label="Progress" column="progress" {...header} />
              <SortHeader label="Tier" column="tier" {...header} />
              <SortHeader label="Rewatches" column="rewatches" {...header} />
              <SortHeader label="Added" column="added" {...header} />
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </Card>
  );
}

// The left bar shows the status colour; the text is in the title cell for screen readers.
export function StatusIndexCell({ anime, index }) {
  const status = watchStatus(anime.anim_status);

  return (
    <td
      className={cx(
        "w-16 border-l-4 px-3 py-2 text-center tabular-nums text-muted",
        status.bar,
      )}
    >
      {index + 1}
    </td>
  );
}

// children: extra content under the title (MyList puts the notes here).
export function TitleCell({ anime, children }) {
  const status = watchStatus(anime.anim_status);

  return (
    <td className="min-w-56 max-w-sm px-3 py-2">
      <Link
        to={`/anime/${anime.external_id}`}
        className="rounded-sm font-semibold text-fg hover:text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent"
      >
        {anime.anim_title}
      </Link>
      <span className="sr-only"> Status: {status.label}.</span>
      {children}
    </td>
  );
}

// Score, type, progress, tier, rewatches, added.
export function StatCells({ anime }) {
  return (
    <>
      <td className="px-3 py-2 text-fg">
        {anime.anim_score != null ? (
          <>
            <span aria-hidden="true">★ </span>
            {anime.anim_score}
          </>
        ) : (
          "-"
        )}
      </td>
      <td className="px-3 py-2 text-fg">{anime.anim_type || "-"}</td>
      <td className="w-32 px-3 py-2">
        <Progress
          current={anime.anim_current_episode}
          total={anime.anim_total_episode}
        />
      </td>
      <td className="px-3 py-2">
        {anime.anim_tier ? <Badge>{anime.anim_tier}</Badge> : "-"}
      </td>
      <td className="px-3 py-2 tabular-nums text-fg">
        {anime.anim_rewatches > 0 ? anime.anim_rewatches : "-"}
      </td>
      <td className="whitespace-nowrap px-3 py-2 text-muted">
        {formatIsoDate(anime.anim_created_at)}
      </td>
    </>
  );
}

// Top row on the poster: score | tier + rewatches | type.
export function CardBadges({ anime }) {
  return (
    <div className="pointer-events-none absolute inset-x-2 top-2 flex items-start justify-between gap-1">
      <Badge className="shrink-0">
        {anime.anim_score != null ? (
          <>
            <Star
              className="size-3 fill-current text-attention"
              aria-hidden="true"
            />
            <span className="sr-only">Score </span>
            {Number(anime.anim_score).toFixed(1)}
          </>
        ) : (
          "N/A"
        )}
      </Badge>

      <div className="flex min-w-0 flex-1 justify-center gap-1 overflow-hidden">
        {anime.anim_tier && (
          <Badge>
            <span className="sr-only">Tier </span>
            {anime.anim_tier}
          </Badge>
        )}
        {anime.anim_rewatches > 0 && (
          <Badge>
            <Repeat className="size-3" aria-hidden="true" />
            <span className="sr-only">Rewatches </span>
            {anime.anim_rewatches}
          </Badge>
        )}
      </div>

      {anime.anim_type && <Badge className="shrink-0">{anime.anim_type}</Badge>}
    </div>
  );
}

export function CardFooter({ anime }) {
  const status = watchStatus(anime.anim_status);
  const total = anime.anim_total_episode > 0 ? anime.anim_total_episode : "?";

  return (
    <div className="mt-auto flex items-center justify-between gap-2 pt-2 text-xs text-muted">
      <span className="shrink-0 tabular-nums">
        {anime.anim_current_episode}/{total} eps
      </span>
      <span className={cx("truncate font-medium", status.text)}>
        {status.label}
      </span>
    </div>
  );
}
