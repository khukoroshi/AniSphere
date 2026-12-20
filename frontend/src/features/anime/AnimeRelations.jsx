import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";

import Badge from "../../components/common/Badge";
import Card from "../../components/common/Card";
import cx from "../../utils/cx";
import {
  httpsUrl,
  relationFormatLabel,
  relationLabel,
  statusLabel,
} from "../../utils/animeLabels";

const INITIAL_COUNT = 6;

function RelationCover({ src }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex h-full items-center justify-center text-xs text-muted">
        No image
      </div>
    );
  }

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover"
    />
  );
}

const CARD =
  "group flex h-full w-full flex-col overflow-hidden rounded-md border border-border bg-canvas text-left transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function RelationItem({ relation }) {
  const descId = useId();
  const ref = useRef(null);
  const [revealed, setRevealed] = useState(false);

  // Only ANIME has a Detail page. Missing type = ANIME (older API shape).
  const isAnime = !relation.type || relation.type === "ANIME";
  const title = relation.title || "Untitled";
  const year = isAnime ? relation.seasonYear : relation.startYear;
  const meta = [
    relationFormatLabel(relation.type, relation.format),
    year,
    relation.status ? statusLabel(relation.status) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  // Touch: a tap outside the card hides "Coming soon" again.
  useEffect(() => {
    if (!revealed) return;
    const hide = (event) => {
      if (!ref.current?.contains(event.target)) setRevealed(false);
    };
    document.addEventListener("pointerdown", hide);
    return () => document.removeEventListener("pointerdown", hide);
  }, [revealed]);

  const content = (
    <>
      <div className="relative aspect-2/3 overflow-hidden border-b border-border bg-subtle">
        <RelationCover src={httpsUrl(relation.coverImage?.large)} />
        <Badge className="absolute left-2 top-2">
          {relationLabel(relation.relationType)}
        </Badge>
        {!isAnime && (
          // Always in the DOM; aria-hidden so it is not read twice
          // (the button points to it with aria-describedby). No animation.
          <span
            id={descId}
            aria-hidden="true"
            className={cx(
              "pointer-events-none absolute inset-0 flex items-center justify-center bg-black/70 px-2 text-center text-sm font-semibold text-white",
              revealed
                ? "opacity-100"
                : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
            )}
          >
            Coming soon
          </span>
        )}
      </div>
      <div className="p-3">
        <h3
          className="line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-fg"
          title={title}
        >
          {title}
        </h3>
        {meta && <p className="mt-2 text-xs text-muted">{meta}</p>}
      </div>
    </>
  );

  return (
    <li ref={ref}>
      {isAnime ? (
        <Link to={`/anime/${relation.externalId}`} className={CARD}>
          {content}
        </Link>
      ) : (
        <button
          type="button"
          aria-disabled="true"
          aria-describedby={descId}
          onClick={() => setRevealed((value) => !value)}
          onBlur={() => setRevealed(false)}
          className={cx(CARD, "cursor-default")}
        >
          {content}
        </button>
      )}
    </li>
  );
}

function AnimeRelations({ relations }) {
  const [expanded, setExpanded] = useState(false);
  const listId = useId();

  if (!Array.isArray(relations) || relations.length === 0) return null;

  const canToggle = relations.length > INITIAL_COUNT;
  const visible = expanded ? relations : relations.slice(0, INITIAL_COUNT);

  return (
    <Card
      as="section"
      aria-labelledby="relations-heading"
      className="p-4 sm:p-6"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="relations-heading" className="text-xl font-semibold">
          Relations
        </h2>
        {canToggle && (
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={listId}
            onClick={() => setExpanded((value) => !value)}
            className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {expanded ? "Show less" : `Show all (${relations.length})`}
          </button>
        )}
      </div>

      <ul
        id={listId}
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4"
      >
        {visible.map((relation) => (
          <RelationItem
            key={`${relation.type ?? "ANIME"}-${relation.externalId}-${relation.relationType}`}
            relation={relation}
          />
        ))}
      </ul>
    </Card>
  );
}

export default AnimeRelations;
