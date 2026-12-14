import { Link } from "react-router-dom";
import Badge from "../../components/common/Badge";
import Card from "../../components/common/Card";
import {
  ArrowDown,
  ArrowUp,
  Pencil,
  Play,
} from "../../components/common/icons";
import { watchStatus } from "../../utils/animeLabels";
import cx from "../../utils/cx";
import { formatIsoDate } from "../../utils/formatDate";
import { IconAction, Poster, Progress } from "./MyListParts";
import { SORT_OPTIONS } from "./sortAnime";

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

function Row({ anime, index, onEdit, onStart, startingId }) {
  const status = watchStatus(anime.anim_status);
  const isPlan = anime.anim_status === "plan to watch";
  const notes = anime.anim_personal_notes?.trim() || "";

  return (
    <tr className="group border-b border-border last:border-b-0 hover:bg-border/30">
      {/* The left bar shows the status colour; the text is in the title cell for screen readers. */}
      <td
        className={cx(
          "w-16 border-l-4 px-3 py-2 text-center tabular-nums text-muted",
          status.bar,
        )}
      >
        {index + 1}
      </td>

      <td className="px-3 py-2">
        <div className="relative w-12 overflow-hidden rounded-md [@media(hover:none)]:w-16">
          <Poster src={anime.anim_img_url} className="aspect-2/3 w-full" />

          {/* Hover/focus actions on top of the poster (white on dark scrim: token exception). */}
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/60 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 motion-reduce:transition-none [@media(hover:none)]:bg-transparent [@media(hover:none)]:opacity-100">
            {isPlan && (
              <IconAction
                label={`Start watching ${anime.anim_title}`}
                loading={startingId === anime.anim_id}
                disabled={startingId !== null}
                onClick={() => onStart(anime)}
                size="poster"
              >
                <Play size={16} aria-hidden="true" className="fill-current" />
              </IconAction>
            )}
            <IconAction
              label={`Edit ${anime.anim_title}`}
              onClick={() => onEdit(anime)}
              size="poster"
            >
              <Pencil size={16} aria-hidden="true" />
            </IconAction>
          </div>
        </div>
      </td>

      <td className="min-w-56 max-w-sm px-3 py-2">
        <Link
          to={`/anime/${anime.external_id}`}
          className="rounded-sm font-semibold text-fg hover:text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent"
        >
          {anime.anim_title}
        </Link>
        <span className="sr-only"> Status: {status.label}.</span>
        {notes && (
          <p className="mt-1 line-clamp-2 whitespace-pre-line text-xs text-muted">
            <span className="sr-only">Notes: </span>
            {notes}
          </p>
        )}
      </td>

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
    </tr>
  );
}

export default function MyListTable({
  animeList,
  sort,
  dir,
  onSort,
  onEdit,
  onStart,
  startingId,
}) {
  const sortLabel =
    SORT_OPTIONS.find((option) => option.value === sort)?.label ?? "Added";
  const header = { sort, dir, onSort };

  return (
    <Card className="hidden overflow-hidden lg:block">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">
            {`Your anime list, sorted by ${sortLabel}, ${dir === "asc" ? "ascending" : "descending"}`}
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
          <tbody>
            {animeList.map((anime, index) => (
              <Row
                key={anime.anim_id}
                anime={anime}
                index={index}
                onEdit={onEdit}
                onStart={onStart}
                startingId={startingId}
              />
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
