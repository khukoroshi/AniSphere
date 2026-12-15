import { Link } from "react-router-dom";

import Card from "../../components/common/Card";
import { CardBadges, CardFooter } from "../watchlist/ListShared";

// Read-only twin of MyListCardRow: no edit/start buttons, no notes.
export default function PublicListCard({ anime }) {
  const detailPath = `/anime/${anime.external_id}`;

  return (
    <Card as="li" className="flex flex-col overflow-hidden">
      <div className="relative aspect-2/3 overflow-hidden border-b border-border bg-subtle">
        <Link
          to={detailPath}
          tabIndex={-1}
          aria-hidden="true"
          className="block h-full w-full"
        >
          {anime.anim_img_url ? (
            <img
              src={anime.anim_img_url}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="flex h-full items-center justify-center text-xs text-muted">
              No image
            </span>
          )}
        </Link>

        <CardBadges anime={anime} />
      </div>

      <div className="flex flex-1 flex-col p-3">
        <h3 className="line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-fg">
          <Link
            to={detailPath}
            title={anime.anim_title}
            className="rounded-sm hover:text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            {anime.anim_title}
          </Link>
        </h3>

        <CardFooter anime={anime} />
      </div>
    </Card>
  );
}
