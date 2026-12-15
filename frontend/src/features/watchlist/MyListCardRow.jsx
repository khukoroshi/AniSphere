import { useId, useState } from "react";
import { Link } from "react-router-dom";
import Card from "../../components/common/Card";
import { Pencil, Play, StickyNote } from "../../components/common/icons";
import cx from "../../utils/cx";
import { IconAction } from "./MyListParts";
import { CardBadges, CardFooter } from "./ListShared";

export default function MyListCardRow({ anime, onEdit, onStart, startingId }) {
  const [notesOpen, setNotesOpen] = useState(false);
  const notesId = useId();

  const isPlan = anime.anim_status === "plan to watch";
  const notes = anime.anim_personal_notes?.trim() || "";
  const detailPath = `/anime/${anime.external_id}`;

  return (
    <Card as="li" className="flex flex-col overflow-hidden">
      {/* POSTER */}
      <div className="relative aspect-2/3 overflow-hidden border-b border-border bg-subtle">
        {/* The title link below is the accessible one, so this link is skipped. */}
        <Link
          to={detailPath}
          tabIndex={-1}
          aria-hidden="true"
          className="block h-full w-full"
        >
          {anime.anim_img_url && (
            <img
              src={anime.anim_img_url}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
          )}
        </Link>

        {/* Top row: score | tier + rewatches | type */}
        <CardBadges anime={anime} />

        {/* Actions, bottom right (always visible: touch screens have no hover) */}
        <div className="absolute bottom-2 right-2 flex gap-1.5">
          {isPlan && (
            <IconAction
              size="lg"
              label={`Start watching ${anime.anim_title}`}
              loading={startingId === anime.anim_id}
              disabled={startingId !== null}
              onClick={() => onStart(anime)}
            >
              <Play size={18} aria-hidden="true" className="fill-current" />
            </IconAction>
          )}
          <IconAction
            size="lg"
            label={`Edit ${anime.anim_title}`}
            onClick={() => onEdit(anime)}
          >
            <Pencil size={18} aria-hidden="true" />
          </IconAction>
        </div>
      </div>

      {/* BODY */}
      <div className="flex flex-1 flex-col p-3">
        <div className="flex items-start gap-1.5">
          {notes && (
            <button
              type="button"
              onClick={() => setNotesOpen((open) => !open)}
              aria-expanded={notesOpen}
              aria-controls={notesId}
              aria-label={notesOpen ? "Hide notes" : "Show notes"}
              title={notesOpen ? "Hide notes" : "Show notes"}
              className={cx(
                "-ml-1 -mt-1 inline-flex size-8 shrink-0 items-center justify-center rounded-md hover:bg-border/40",
                "focus-visible:outline-2 focus-visible:outline-accent",
                notesOpen ? "text-accent" : "text-muted",
              )}
            >
              <StickyNote size={16} aria-hidden="true" />
            </button>
          )}

          <h3 className="line-clamp-2 min-h-10 min-w-0 flex-1 text-sm font-semibold leading-5 text-fg">
            <Link
              to={detailPath}
              title={anime.anim_title}
              className="rounded-sm hover:text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent"
            >
              {anime.anim_title}
            </Link>
          </h3>
        </div>

        {notes && (
          <p
            id={notesId}
            hidden={!notesOpen}
            className="mt-2 whitespace-pre-wrap wrap-break-words rounded-md border border-border bg-canvas p-2 text-xs text-muted"
          >
            {notes}
          </p>
        )}

        <CardFooter anime={anime} />
      </div>
    </Card>
  );
}
