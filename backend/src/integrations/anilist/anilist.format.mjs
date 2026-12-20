const MAX_GENRES = 3;
const DESCRIPTION_MAX_LENGTH = 220;
const ELLIPSIS = "...";

export const FEATURED_FETCH_COUNT = 16;
const FEATURED_MAX_ITEMS = 8;
const FEATURED_MIN_BANNERS = 5;

// &amp; must be decoded last so "&amp;lt;" becomes "&lt;", not "<".
const ENTITIES = [
  ["&lt;", "<"],
  ["&gt;", ">"],
  ["&quot;", '"'],
  ["&#039;", "'"],
  ["&#39;", "'"],
  ["&amp;", "&"],
];

const decodeEntities = (text) =>
  ENTITIES.reduce((acc, [from, to]) => acc.replaceAll(from, to), text);

// Turns AniList HTML into short plain text. Returns null when nothing is left.
export const toPlainText = (html, maxLength = DESCRIPTION_MAX_LENGTH) => {
  if (typeof html !== "string") return null;

  const text = decodeEntities(
    html.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, ""),
  )
    .replace(/\s+/g, " ")
    .trim();

  if (text === "") return null;
  if (text.length <= maxLength) return text;

  const limit = maxLength - ELLIPSIS.length;
  let cut = text.slice(0, limit);

  // Cut at a word boundary unless the cut already falls on a space.
  if (text[limit] !== " ") {
    const lastSpace = cut.lastIndexOf(" ");
    if (lastSpace > 0) cut = cut.slice(0, lastSpace);
  }

  return `${cut.trimEnd()}${ELLIPSIS}`;
};

// Keeps the item untouched unless it has more than MAX_GENRES genres.
export const limitGenres = (item) =>
  Array.isArray(item?.genres) && item.genres.length > MAX_GENRES
    ? { ...item, genres: item.genres.slice(0, MAX_GENRES) }
    : item;

const toFeaturedItem = (item) => ({
  id: item.id,
  title: item.title,
  bannerImage: item.bannerImage ?? null,
  coverImage: {
    extraLarge: item.coverImage?.extraLarge ?? null,
    large: item.coverImage?.large ?? null,
    color: item.coverImage?.color ?? null,
  },
  format: item.format ?? null,
  episodes: item.episodes ?? null,
  status: item.status,
  averageScore: item.averageScore ?? null,
  genres: (item.genres ?? []).slice(0, MAX_GENRES),
  season: item.season ?? null,
  seasonYear: item.seasonYear ?? null,
  description: toPlainText(item.description),
});

// Keep items with a banner. If fewer than FEATURED_MIN_BANNERS, fill with
// items that only have a large cover. Never more than FEATURED_MAX_ITEMS.
export const pickFeatured = (media) => {
  const withBanner = media.filter((item) => item.bannerImage);
  let picked = withBanner;

  if (withBanner.length < FEATURED_MIN_BANNERS) {
    const filler = media.filter(
      (item) => !item.bannerImage && item.coverImage?.extraLarge,
    );
    picked = [...withBanner, ...filler];
  }

  return picked.slice(0, FEATURED_MAX_ITEMS).map(toFeaturedItem);
};

const CHARACTER_ROLES = new Set(["MAIN", "SUPPORTING", "BACKGROUND"]);

const toImage = (image) => (image?.large ? { large: image.large } : null);

const toPerson = (person) => ({
  id: person.id,
  name: {
    full: person.name?.full ?? null,
    native: person.name?.native ?? null,
  },
  image: toImage(person.image),
});

// One AniList character edge -> API shape. Only Japanese voice actors are kept
// (the query already asks for them; this check is a safety net).
// Returns null for an edge without a valid character, so callers can drop it.
export const toCharacterItem = (edge) => {
  const node = edge?.node;
  if (!node || !Number.isInteger(node.id)) return null;

  return {
    ...toPerson(node),
    role: CHARACTER_ROLES.has(edge.role) ? edge.role : "BACKGROUND",
    voiceActors: (edge.voiceActors ?? [])
      .filter(
        (actor) =>
          actor &&
          Number.isInteger(actor.id) &&
          actor.languageV2 === "Japanese",
      )
      .map(toPerson),
  };
};

// AniList Character -> { id, name: { full, native }, image: { large }|null }.
// Returns null when there is no valid character (caller maps this to 404).
export const toCharacterRecord = (character) =>
  character && Number.isInteger(character.id) ? toPerson(character) : null;

const RELATION_ORDER = [
  "PREQUEL",
  "SEQUEL",
  "PARENT",
  "ADAPTATION",
  "SIDE_STORY",
  "SPIN_OFF",
  "ALTERNATIVE",
];
const RELATIONS_MAX_ITEMS = 30;
// Light novels are MANGA nodes with format NOVEL.
const RELATION_NODE_TYPES = new Set(["ANIME", "MANGA"]);

// Unknown or "other" relation types sort after all listed ones.
const relationRank = (type) => {
  const index = RELATION_ORDER.indexOf(type);
  return index === -1 ? RELATION_ORDER.length : index;
};

// Inside one relation group: ANIME first, then MANGA.
const nodeTypeRank = (type) => (type === "ANIME" ? 0 : 1);

// Same title rule as the catalog: romaji, then english, then native.
const pickRelationTitle = (title) =>
  title?.romaji || title?.english || title?.native || "Unknown";

// AniList `relations { edges }` -> flat list for the Detail page.
// Keeps ANIME and MANGA nodes (light novels included); anything else is
// dropped before the cap. Sorts by RELATION_ORDER, then ANIME before MANGA
// (stable: AniList order is kept otherwise) and returns at most
// RELATIONS_MAX_ITEMS items. Always returns an array.
// externalId is an AniList ID of the node's own type (a manga ID for MANGA).
export const toRelationItems = (relations) =>
  (relations?.edges ?? [])
    .filter(
      (edge) =>
        RELATION_NODE_TYPES.has(edge?.node?.type) &&
        Number.isInteger(edge.node.id),
    )
    .map((edge) => ({
      externalId: edge.node.id,
      type: edge.node.type,
      title: pickRelationTitle(edge.node.title),
      relationType:
        typeof edge.relationType === "string" ? edge.relationType : "OTHER",
      format: edge.node.format ?? null,
      coverImage: toImage(edge.node.coverImage),
      status: edge.node.status ?? null,
      seasonYear: edge.node.seasonYear ?? null,
      startYear: Number.isInteger(edge.node.startDate?.year)
        ? edge.node.startDate.year
        : null,
    }))
    .sort(
      (a, b) =>
        relationRank(a.relationType) - relationRank(b.relationType) ||
        nodeTypeRank(a.type) - nodeTypeRank(b.type),
    )
    .slice(0, RELATIONS_MAX_ITEMS);
