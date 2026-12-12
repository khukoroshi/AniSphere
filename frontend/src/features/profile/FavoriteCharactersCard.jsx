import Card from "../../components/common/Card";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PosterRowSkeleton,
} from "../../components/common/StateBlocks";
import FavoriteCharacterItem from "./FavoriteCharacterItem";

const SKELETON_COUNT = 4;
const GRID = "mt-3 grid gap-2 sm:grid-cols-2";
const EMPTY_SELF =
  "You haven't picked any favorite characters yet. Tap the heart on a character card.";
const CHARACTER_LINES = ["h-4 w-4/5"];

function CharactersSkeleton() {
  return (
    <LoadingState label="Loading favorite characters…">
      <ul aria-hidden="true" className={GRID}>
        {Array.from({ length: SKELETON_COUNT }, (_, index) => (
          <PosterRowSkeleton key={index} lines={CHARACTER_LINES} />
        ))}
      </ul>
    </LoadingState>
  );
}

function CharactersBody({ favorites, isSelf }) {
  const { items, loading, error, retry } = favorites;

  if (loading) return <CharactersSkeleton />;
  if (error) {
    return (
      <ErrorState error={error} noun="Favorite characters" onRetry={retry} />
    );
  }
  if (items.length === 0) {
    return (
      <EmptyState
        className="mt-3"
        message={isSelf ? EMPTY_SELF : "No favorite characters yet."}
        actionTo={isSelf ? "/" : undefined}
        actionLabel="Browse anime"
      />
    );
  }

  return (
    <ul className={GRID}>
      {items.map((character) => (
        <FavoriteCharacterItem
          key={character.externalId}
          character={character}
        />
      ))}
    </ul>
  );
}

function FavoriteCharactersCard({ favorites, isSelf }) {
  const showCount = !favorites.loading && !favorites.error;
  const heading = showCount
    ? `Characters (${favorites.items.length}/${favorites.limit})`
    : "Characters";

  return (
    <Card
      as="section"
      aria-labelledby="favorite-characters-heading"
      className="p-4 sm:p-5"
    >
      <h3 id="favorite-characters-heading" className="text-base font-semibold">
        {heading}
      </h3>
      <CharactersBody favorites={favorites} isSelf={isSelf} />
    </Card>
  );
}

export default FavoriteCharactersCard;
