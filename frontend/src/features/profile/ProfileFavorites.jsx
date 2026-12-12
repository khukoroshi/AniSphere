import Card from "../../components/common/Card";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PosterRowSkeleton,
} from "../../components/common/StateBlocks";
import FavoriteCharactersCard from "./FavoriteCharactersCard";
import FavoriteAnimeItem from "./FavoriteAnimeItem";

const SKELETON_COUNT = 4;
const GRID = "mt-3 grid gap-2 sm:grid-cols-2";
const EMPTY_SELF =
  "You haven't picked any favorite anime yet. Tap the heart on an anime page.";

const ANIME_LINES = ["h-4 w-4/5", "h-3 w-1/3"];

function FavoriteSkeleton() {
  return (
    <LoadingState label="Loading favorite anime…">
      <ul aria-hidden="true" className={GRID}>
        {Array.from({ length: SKELETON_COUNT }, (_, index) => (
          <PosterRowSkeleton key={index} lines={ANIME_LINES} />
        ))}
      </ul>
    </LoadingState>
  );
}

function FavoriteAnimeBody({ favorites, isSelf }) {
  const { items, loading, error, retry } = favorites;

  if (loading) return <FavoriteSkeleton />;
  if (error) {
    return <ErrorState error={error} noun="Favorite anime" onRetry={retry} />;
  }
  if (items.length === 0) {
    return (
      <EmptyState
        className="mt-3"
        message={isSelf ? EMPTY_SELF : "No favorite anime yet."}
        actionTo={isSelf ? "/" : undefined}
        actionLabel="Browse anime"
      />
    );
  }

  return (
    <ul className={GRID}>
      {items.map((anime) => (
        <FavoriteAnimeItem key={anime.externalId} anime={anime} />
      ))}
    </ul>
  );
}

function ProfileFavorites({ favorites, characterFavorites, isSelf }) {
  const showCount = !favorites.loading && !favorites.error;
  const animeHeading = showCount
    ? `Anime (${favorites.items.length}/${favorites.limit})`
    : "Anime";

  return (
    <section aria-labelledby="profile-favorites-heading">
      <h2 id="profile-favorites-heading" className="text-xl font-semibold">
        Favorites
      </h2>

      <div className="mt-3 space-y-4">
        <Card
          as="section"
          aria-labelledby="favorite-anime-heading"
          className="p-4 sm:p-5"
        >
          <h3 id="favorite-anime-heading" className="text-base font-semibold">
            {animeHeading}
          </h3>
          <FavoriteAnimeBody favorites={favorites} isSelf={isSelf} />
        </Card>

        <FavoriteCharactersCard
          favorites={characterFavorites}
          isSelf={isSelf}
        />
      </div>
    </section>
  );
}

export default ProfileFavorites;
