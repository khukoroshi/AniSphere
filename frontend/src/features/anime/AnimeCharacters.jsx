import { Link } from "react-router-dom";
import { ChevronRight } from "../../components/common/icons";
import Card from "../../components/common/Card";
import CharacterCard from "./CharacterCard";
import useAnimeCharacters from "./useAnimeCharacters";

import CharactersSkeleton from "./CharactersSkeleton";
import { EmptyState, ErrorState } from "../../components/common/StateBlocks";

// di dalam komponen:

function AnimeCharacters({ animeId, title }) {
  const { characters, meta, loading, error, retry } =
    useAnimeCharacters(animeId);
  const showAll = !loading && !error && meta?.hasNextPage === true;
  let body;

  if (loading) {
    body = <CharactersSkeleton count={6} />;
  } else if (error) {
    body = <ErrorState message={error} onRetry={retry} className="" />;
  } else if (characters.length === 0) {
    body = <EmptyState message="No characters listed yet." />;
  } else {
    body = (
      <ul className="grid gap-3 sm:grid-cols-2">
        {characters.map((character) => (
          <CharacterCard
            key={character.id}
            character={character}
            compactOnPhone
          />
        ))}
      </ul>
    );
  }

  return (
    <Card
      as="section"
      aria-labelledby="characters-heading"
      className="p-4 sm:p-6"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="characters-heading" className="text-xl font-semibold">
          <Link
            to={`/anime/${animeId}/characters`}
            className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Characters
          </Link>
        </h2>
        {showAll && (
          <Link
            to={`/anime/${animeId}/characters`}
            aria-label={`All characters of ${title}`}
            className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            All characters
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        )}
      </div>
      {body}
    </Card>
  );
}

export default AnimeCharacters;
