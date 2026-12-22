import { Link } from "react-router-dom";

import { watchStatus } from "../../utils/animeLabels";
import { formatIsoDate } from "../../utils/formatDate";

// Item shape comes from publicAnimeAdapter (anim_* fields).
function LastUpdateItem({ item, compact = false, onClick }) {
  const status = watchStatus(item.anim_status);
  const total = item.anim_total_episode > 0 ? item.anim_total_episode : "?";
  const hasScore = item.anim_score !== null && item.anim_score !== undefined;

  return (
    <li className="min-w-0">
      <Link
        to={`/anime/${item.external_id}`}
        onClick={onClick}
        className="flex min-h-18 overflow-hidden rounded-md border border-border bg-canvas hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <div className="h-18 w-12 shrink-0 bg-border">
          {item.anim_img_url ? (
            <img
              src={item.anim_img_url}
              alt=""
              width={48}
              height={72}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center px-1 text-center text-[10px] leading-tight text-muted">
              No image
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-3 py-1.5 text-xs">
          <p className="truncate text-sm font-medium text-fg">
            {item.anim_title}
          </p>
          <p className="flex flex-wrap gap-x-2 text-muted">
            <span className={`font-medium ${status.text}`}>{status.label}</span>
            <span>
              {item.anim_current_episode}/{total} eps
            </span>
            {!compact && hasScore && <span>Score: {item.anim_score}</span>}
          </p>
          {!compact && (
            <p className="text-muted">
              Updated {formatIsoDate(item.anim_updated_at)}
            </p>
          )}
        </div>
      </Link>
    </li>
  );
}

export default LastUpdateItem;
