import { useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";

import Card from "../../components/common/Card";
import { ChevronLeft } from "../../components/common/icons";
import CharacterCard from "./CharacterCard";
import CharactersPager from "./CharactersPager";
import useAnimeCharacters from "./useAnimeCharacters";
import CharactersSkeleton from "./CharactersSkeleton";
import { EmptyState, ErrorState } from "../../components/common/StateBlocks";

const PER_PAGE = 24;

function parsePage(value) {
  if (!/^[1-9]\d*$/.test(value ?? "")) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : null;
}

const linkClass =
  "inline-flex min-h-11 items-center gap-1 text-sm font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function AllCharactersSection({ animeId }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const sectionRef = useRef(null);
  const headingRef = useRef(null);

  const rawPage = searchParams.get("page");
  const parsedPage = parsePage(rawPage);
  const page = parsedPage ?? 1;

  // An invalid ?page= is replaced (no extra history entry) by page 1.
  useEffect(() => {
    if (rawPage === null || parsedPage !== null) return;
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete("page");
        return next;
      },
      { replace: true },
    );
  }, [rawPage, parsedPage, setSearchParams]);

  const { characters, meta, loading, error, retry } = useAnimeCharacters(
    animeId,
    { page, perPage: PER_PAGE },
  );

  const goToPage = (nextPage) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      if (nextPage <= 1) next.delete("page");
      else next.set("page", String(nextPage));
      return next;
    });
    sectionRef.current?.scrollIntoView({ block: "start" });
    headingRef.current?.focus({ preventScroll: true });
  };

  const perPage = meta?.perPage ?? PER_PAGE;
  const totalPages =
    typeof meta?.total === "number" && meta.total > 0
      ? Math.ceil(meta.total / perPage)
      : null;

  let body;

  if (loading) {
    body = <CharactersSkeleton count={PER_PAGE} />;
  } else if (error) {
    body = <ErrorState message={error} onRetry={retry} className="" />;
  } else if (characters.length === 0) {
    body =
      page > 1 ? (
        /* blok "No characters on this page." + "Go to page 1" tetap */
        <div className="space-y-2">
          <p className="text-sm text-muted">No characters on this page.</p>
          <Link to={`/anime/${animeId}/characters`} className={linkClass}>
            Go to page 1
          </Link>
        </div>
      ) : (
        <EmptyState message="No characters listed yet." />
      );
  } else {
    body = (
      <>
        <ul className="grid gap-3 sm:grid-cols-2">
          {characters.map((character) => (
            <CharacterCard
              key={character.id}
              character={character}
              compactOnPhone
            />
          ))}
        </ul>
        {(page > 1 || meta?.hasNextPage || totalPages > 1) && (
          <CharactersPager
            page={page}
            totalPages={totalPages}
            hasNextPage={Boolean(meta?.hasNextPage)}
            onPageChange={goToPage}
            className="mt-6"
          />
        )}
      </>
    );
  }

  return (
    <div className="space-y-2">
      <Link to={`/anime/${animeId}`} className={linkClass}>
        <ChevronLeft size={16} aria-hidden="true" />
        Back to details
      </Link>

      <div ref={sectionRef} className="scroll-mt-20">
        <Card
          as="section"
          aria-labelledby="all-characters-heading"
          className="p-4 sm:p-6"
        >
          <h2
            id="all-characters-heading"
            ref={headingRef}
            tabIndex={-1}
            className="mb-3 rounded-sm text-xl font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Characters
          </h2>
          {body}
        </Card>
      </div>
    </div>
  );
}

export default AllCharactersSection;
