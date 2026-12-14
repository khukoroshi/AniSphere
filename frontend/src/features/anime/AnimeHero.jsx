import { useState } from "react";

import EditAnimeModal from "../../components/features/anime/EditAnimeModal";
import { Check, Pencil, Star } from "../../components/common/icons";
import {
  formatLabel,
  getAnimeTitle,
  getTrailer,
  statusLabel,
  watchStatus,
} from "../../utils/animeLabels";
import TrailerButton from "./TrailerButton";
import { useWatchlist } from "../watchlist/useWatchlist";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import useAddToList from "../watchlist/useAddToList";
import AnimeScoreCard from "./AnimeScoreCard";
import FavoriteButton from "../favorites/FavoriteButton";

const STATUS_TONES = {
  RELEASING: "success",
  NOT_YET_RELEASED: "attention",
  CANCELLED: "danger",
};

// coverImage.color comes from an external API and goes into a style attribute.
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

function getAlternativeTitles(title, mainTitle) {
  const seen = new Set([mainTitle]);
  return [title?.english, title?.native].filter((value) => {
    if (!value || seen.has(value)) return false;
    seen.add(value);
    return true;
  });
}

function AnimeHero({ anime }) {
  const { addToList, pendingStatus } = useAddToList();
  const {
    findByExternalId,
    loading: listLoading,
    update,
    remove,
  } = useWatchlist();
  const [editing, setEditing] = useState(false);
  const [feedback, setFeedback] = useState(null); // { ok, text }

  const entry = findByExternalId(anime.id);
  const listStatus = entry ? watchStatus(entry.anim_status) : null;

  const title = getAnimeTitle(anime.title);
  const alternatives = getAlternativeTitles(anime.title, title);
  const poster = anime.coverImage?.extraLarge || anime.coverImage?.large;
  const color = HEX_COLOR.test(anime.coverImage?.color ?? "")
    ? anime.coverImage.color
    : null;
  const format = formatLabel(anime.format);

  const trailer = getTrailer(anime.trailer);

  const handleAdd = async (status) => {
    setFeedback(null);
    const result = await addToList(anime.id, status, title);
    if (!result) return;

    if (result.ok) {
      setFeedback({ ok: true, text: result.message });
    } else if (result.alreadyInList) {
      setFeedback({ ok: true, text: `${title} is already in your list.` });
    } else {
      setFeedback({ ok: false, text: result.message });
    }
  };

  const handleSave = async (animId, payload) => {
    await update(animId, payload);
    setFeedback(null);
    setEditing(false);
  };

  const handleDelete = async (animId) => {
    await remove(animId);
    setFeedback(null);
    setEditing(false);
  };

  const renderAddButton = (status, label, variant) => (
    <Button
      variant={variant}
      loading={pendingStatus === status}
      disabled={listLoading || pendingStatus !== null}
      onClick={() => handleAdd(status)}
    >
      {label}
    </Button>
  );
  return (
    <header>
      {/* Banner strip: fixed height, so nothing shifts when it loads */}
      <div
        className="relative h-40 overflow-hidden rounded-md bg-subtle sm:h-56 lg:h-64"
        style={
          !anime.bannerImage && color
            ? {
                backgroundImage: `linear-gradient(to bottom right, ${color}59, transparent)`,
              }
            : undefined
        }
      >
        {anime.bannerImage && (
          <img
            src={anime.bannerImage}
            alt=""
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-canvas to-transparent"
        />
      </div>

      {/* Below lg: one centered column. From lg: poster | text | score card. */}
      <div className="relative flex flex-col items-center gap-4 px-4 sm:px-6 md:flex-row md:justify-center md:gap-6 md:flex-nowrap lg:items-start">
        {/* Poster hangs over the banner; self-start stops it stretching */}
        <div className="relative z-10 -mt-24 w-32 shrink-0 space-y-3 self-center sm:-mt-32 sm:w-44 lg:-mt-40 lg:w-56 lg:self-start">
          <div className="overflow-hidden rounded-md border border-border bg-subtle">
            <div className="aspect-[2/3]">
              {poster && (
                <img
                  src={poster}
                  alt={title}
                  loading="eager"
                  decoding="async"
                  className="size-full object-cover"
                />
              )}
            </div>
          </div>

          <div className="relative flex gap-2 *:h-11! [&_button]:h-11!">
            {trailer && (
              <TrailerButton
                site={anime.trailer?.site}
                videoId={anime.trailer?.id}
                thumbnail={trailer.thumbnail}
                title={`${title} trailer`}
              />
            )}
            <FavoriteButton
              key={anime.id}
              name={title}
              externalId={anime.id}
              appearance="button"
            />
          </div>
        </div>

        <div className="min-w-0 lg:flex-1 space-y-3 text-center lg:pt-4 md:text-left md:flex-initial">
          <h1 className="wrap-break-word text-2xl font-semibold leading-tight text-fg sm:text-3xl">
            {title}
          </h1>

          {alternatives.length > 0 && (
            <p className="wrap-break-word text-sm text-muted">
              {alternatives.join(" · ")}
            </p>
          )}

          <div className="relative min-w-0 lg:flex-1 space-y-3 text-center lg:pt-4 md:text-left md:flex-initial">
            <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
              {format && <Badge>{format}</Badge>}
              {anime.status && (
                <Badge tone={STATUS_TONES[anime.status] ?? "neutral"}>
                  {statusLabel(anime.status)}
                </Badge>
              )}
              {anime.averageScore != null && (
                <Badge className="lg:hidden">
                  <Star size={12} aria-hidden="true" />
                  <span className="sr-only">Score </span>
                  {(anime.averageScore / 10).toFixed(1)}
                </Badge>
              )}
            </div>

            {anime.genres?.length > 0 && (
              <ul className="flex flex-wrap justify-center gap-2 md:justify-start">
                {anime.genres.map((genre) => (
                  <li key={genre}>
                    <Badge tone="accent">{genre}</Badge>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 md:justify-start">
              {entry ? (
                <>
                  <Badge tone={listStatus.tone}>
                    <Check size={12} aria-hidden="true" />
                    In your list: {listStatus.label}
                  </Badge>
                  <Button variant="secondary" onClick={() => setEditing(true)}>
                    <Pencil size={16} aria-hidden="true" />
                    Edit entry
                  </Button>
                </>
              ) : (
                <>
                  {renderAddButton("watching", "+ Watchlist", "primary")}
                  {renderAddButton(
                    "plan to watch",
                    "+ Plan to Watch",
                    "secondary",
                  )}
                </>
              )}
            </div>

            <p
              aria-live="polite"
              className={`min-h-5 text-sm ${
                feedback && !feedback.ok ? "text-danger" : "text-muted"
              }`}
            >
              {feedback?.text}
            </p>
            {/* Laptop only; below lg the small score badge above is used instead */}
            <AnimeScoreCard
              averageScore={anime.averageScore}
              className="hidden w-52 shrink-0 lg:flex absolute lg:right-8 top-1/2 -translate-y-1/2"
            />
          </div>
        </div>
      </div>
      {editing && entry && (
        <EditAnimeModal
          anime={entry}
          onClose={() => setEditing(false)}
          onSave={handleSave}
          onDelete={handleDelete}
        />
      )}
    </header>
  );
}

export default AnimeHero;
