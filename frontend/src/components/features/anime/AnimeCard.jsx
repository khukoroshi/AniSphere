import { Link } from "react-router-dom";
import { getAnimeTitle } from "../../../utils/animeLabels";
import { formatIsoDate } from "../../../utils/formatDate";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function AnimeCard({ anime, onIncrement, onEdit, actionError = null }) {
  const total = anime.anim_total_episode;
  const current = anime.anim_current_episode;
  const hasTotal = total > 0;

  const percent = hasTotal
    ? Math.min(Math.floor((current / total) * 100), 100)
    : 0;
  const remaining = hasTotal ? Math.max(total - current, 0) : null;
  const isCompleted = hasTotal && current >= total;

  const title = getAnimeTitle({ romaji: anime.anim_title });
  const addedDate = anime.anim_created_at
    ? formatIsoDate(anime.anim_created_at)
    : null;
  const meta = [anime.anim_type, addedDate && `Added ${addedDate}`]
    .filter(Boolean)
    .join(" · ");

  const remainingText =
    remaining === 0
      ? "All episodes watched"
      : `${remaining} ${remaining === 1 ? "episode" : "episodes"} left`;

  return (
    <div className="flex min-h-48 overflow-hidden rounded-md border border-border bg-subtle">
      {/* POSTER */}
      <div className="relative w-24 shrink-0 bg-border sm:w-32">
        {anime.anim_img_url ? (
          <img
            src={anime.anim_img_url}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-muted">
            No image
          </div>
        )}
      </div>

      {/* CONTENT */}
      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        {/* TITLE + SCORE + TIER */}
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold leading-snug text-fg">
              <Link
                to={`/anime/${anime.external_id}`}
                className={`wrap-break-words hover:text-accent hover:underline ${focusRing}`}
              >
                {title}
              </Link>
            </h2>
            {meta && <p className="mt-1 text-sm text-muted">{meta}</p>}
          </div>

          <dl className="flex shrink-0 gap-5 sm:text-right">
            <div>
              <dt className="text-xs text-muted">My Score</dt>
              <dd className="text-sm font-semibold text-fg">
                {anime.anim_score != null
                  ? `${anime.anim_score}/10`
                  : "Not rated"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Tier</dt>
              <dd className="text-sm font-semibold text-fg">
                {anime.anim_tier ?? "-"}
              </dd>
            </div>
          </dl>
        </div>

        {/* PROGRESS */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted">Episode</span>
            <span className="font-medium text-fg">
              {current} / {hasTotal ? total : "?"}
            </span>
          </div>

          {hasTotal && (
            <div
              role="progressbar"
              aria-label={`Progress for ${title}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="mt-2 h-2 overflow-hidden rounded-full bg-border"
            >
              <div
                className="h-full rounded-full bg-accent-emphasis transition-all motion-reduce:transition-none"
                style={{ width: `${percent}%` }}
              />
            </div>
          )}

          <p className="mt-1.5 text-xs text-muted">
            {hasTotal
              ? `${percent}% watched · ${remainingText}`
              : "Total episodes unknown"}
          </p>
        </div>

        {/* STATUS */}
        {anime.anim_status && (
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full border border-accent px-2.5 py-0.5 text-xs font-medium capitalize text-accent">
              {anime.anim_status}
            </span>
          </div>
        )}

        {/* NOTES (plain text preview) */}
        <div className="mt-4 rounded-md border border-border bg-canvas p-3">
          {anime.anim_personal_notes ? (
            <>
              <p className="text-xs font-semibold text-muted">My Notes</p>
              <p className="mt-1 line-clamp-2 wrap-break-words text-sm text-fg">
                {anime.anim_personal_notes}
              </p>
            </>
          ) : (
            <button
              type="button"
              onClick={onEdit}
              className={`text-sm text-accent hover:underline ${focusRing}`}
            >
              Add a note
            </button>
          )}
        </div>

        {/* ACTIONS */}
        <div className="mt-auto flex flex-wrap gap-2 pt-4">
          <button
            type="button"
            onClick={() => onIncrement(anime.anim_id)}
            disabled={isCompleted}
            aria-label={`Add one episode to ${title}`}
            title={isCompleted ? "All episodes watched" : "Add one episode"}
            className={`h-11 rounded-md bg-accent-emphasis px-4 text-sm font-medium text-on-accent transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`}
          >
            +1 episode
          </button>

          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit ${title}`}
            className={`h-11 rounded-md border border-border-strong px-4 text-sm font-medium text-fg transition hover:bg-canvas ${focusRing}`}
          >
            Edit
          </button>
        </div>
        {actionError && (
          <p role="alert" className="mt-2 text-sm font-medium text-danger">
            {actionError}
          </p>
        )}
      </div>
    </div>
  );
}

export default AnimeCard;
