const FORMAT_LABELS = {
  TV: "TV",
  TV_SHORT: "TV Short",
  MOVIE: "Movie",
  SPECIAL: "Special",
  OVA: "OVA",
  ONA: "ONA",
  MUSIC: "Music",
};

const STATUS_LABELS = {
  FINISHED: "Finished",
  RELEASING: "Airing",
  NOT_YET_RELEASED: "Not yet released",
  CANCELLED: "Cancelled",
  HIATUS: "Hiatus",
};

const SEASON_LABELS = {
  WINTER: "Winter",
  SPRING: "Spring",
  SUMMER: "Summer",
  FALL: "Fall",
};

// const SOURCE_LABELS = {
//   ORIGINAL: "Original",
//   MANGA: "Manga",
//   LIGHT_NOVEL: "Light novel",
//   VISUAL_NOVEL: "Visual novel",
//   VIDEO_GAME: "Video game",
//   OTHER: "Other",
//   NOVEL: "Novel",
//   DOUJINSHI: "Doujinshi",
//   ANIME: "Anime",
//   WEB_NOVEL: "Web novel",
//   LIVE_ACTION: "Live action",
//   GAME: "Game",
//   COMIC: "Comic",
//   MULTIMEDIA_PROJECT: "Multimedia project",
//   PICTURE_BOOK: "Picture book",
// };

// "LIGHT_NOVEL" -> "Light Novel"
const toTitleCase = (value) =>
  value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

export function sourceLabel(source) {
  if (!source) return null;
  return toTitleCase(source);
}

const TRAILER_SITES = {
  youtube: {
    label: "YouTube",
    url: (id) => `https://www.youtube.com/watch?v=${id}`,
  },
  dailymotion: {
    label: "Dailymotion",
    url: (id) => `https://www.dailymotion.com/video/${id}`,
  },
};
const TRAILER_ID = /^[\w-]+$/;

// Trailer data comes from an external API.
// Returns { url, thumbnail, siteLabel } or null.
export function getTrailer(trailer) {
  if (!trailer || typeof trailer.id !== "string") return null;
  if (!TRAILER_ID.test(trailer.id)) return null;

  const site =
    typeof trailer.site === "string" ? trailer.site.toLowerCase() : "";
  if (!Object.hasOwn(TRAILER_SITES, site)) return null;

  let thumbnail = null;
  try {
    if (new URL(trailer.thumbnail).protocol === "https:") {
      thumbnail = trailer.thumbnail;
    }
  } catch {
    // Missing or invalid thumbnail: the button is shown without a preview.
  }

  return {
    url: TRAILER_SITES[site].url(trailer.id),
    thumbnail,
    siteLabel: TRAILER_SITES[site].label,
  };
}

export function seasonLabel(season) {
  if (!season) return null;
  return SEASON_LABELS[season] ?? null;
}

const RELATION_LABELS = {
  PREQUEL: "Prequel",
  SEQUEL: "Sequel",
  PARENT: "Parent story",
  SIDE_STORY: "Side story",
  SPIN_OFF: "Spin-off",
  ADAPTATION: "Adaptation", // baru
  ALTERNATIVE: "Alternative",
  OTHER: "Other",
};

// Unknown or missing codes fall back to "Other".
export function relationLabel(type) {
  return typeof type === "string" && Object.hasOwn(RELATION_LABELS, type)
    ? RELATION_LABELS[type]
    : "Other";
}

const MANGA_FORMAT_LABELS = {
  MANGA: "Manga",
  NOVEL: "Light novel",
  ONE_SHOT: "One-shot",
};

// Kind label for a Relations card. Missing type = ANIME (older API shape).
export function relationFormatLabel(type, format) {
  if (!type || type === "ANIME") return formatLabel(format);
  if (!format) return "Manga";
  return MANGA_FORMAT_LABELS[format] ?? toTitleCase(format);
}

// External image URLs: https only. Returns the URL or null.
export function httpsUrl(value) {
  if (typeof value !== "string") return null;
  try {
    return new URL(value).protocol === "https:" ? value : null;
  } catch {
    return null;
  }
}

// Romaji first, then English, then native. Use for every AniList title.
// Watchlist titles (anim_title) are shown as-is, not through this helper.
export function getAnimeTitle(title) {
  return title?.romaji || title?.english || title?.native || "Untitled";
}

export function formatLabel(format) {
  if (!format) return null;
  return FORMAT_LABELS[format] ?? format.replaceAll("_", " ");
}

export function statusLabel(status) {
  if (!status) return "-";
  return STATUS_LABELS[status] ?? status.replaceAll("_", " ");
}

// export function sourceLabel(source) {
//   if (!source) return null;
//   return SOURCE_LABELS[source] ?? source.replaceAll("_", " ");
// }

const WATCH_STATUS = {
  watching: {
    label: "Watching",
    tone: "accent",
    bar: "border-l-accent",
    text: "text-accent",
    fill: "bg-accent",
  },
  completed: {
    label: "Completed",
    tone: "success",
    bar: "border-l-success",
    text: "text-success",
    fill: "bg-success",
  },
  "plan to watch": {
    label: "Plan to Watch",
    tone: "attention",
    bar: "border-l-attention",
    text: "text-attention",
    fill: "bg-attention",
  },
  dropped: {
    label: "Dropped",
    tone: "danger",
    bar: "border-l-danger",
    text: "text-danger",
    fill: "bg-danger",
  },
};

// Watchlist status (user_anime), not the AniList airing status.
export function watchStatus(status) {
  return (
    WATCH_STATUS[status] ?? {
      label: status || "-",
      tone: "neutral",
      bar: "border-l-border",
      text: "text-muted",
      fill: "bg-border",
    }
  );
}
