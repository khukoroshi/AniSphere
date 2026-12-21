import { useCallback, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";

import Button from "../components/common/Button";
import Card from "../components/common/Card";
import { ChevronLeft, ChevronRight } from "../components/common/icons";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/StateBlocks";
import { useAuth } from "../context/useAuth";
import UserCard, { UserCardSkeleton } from "../features/users/UserCard";
import UserSearchBox, {
  MAX_QUERY_LENGTH,
} from "../features/users/UserSearchBox";
import useUserList from "../features/users/useUserList";
import MainLayout from "../layouts/MainLayout";

const MAX_PAGE = 1000;
const GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4";

function parsePage(value) {
  const page = /^\d+$/.test(value ?? "") ? Number(value) : 1;
  return page >= 1 && page <= MAX_PAGE ? page : 1;
}

function Users() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = (searchParams.get("q") ?? "")
    .trim()
    .slice(0, MAX_QUERY_LENGTH)
    .trim();
  const page = parsePage(searchParams.get("page"));
  const { users, hasNextPage, error, loading, retry } = useUserList(
    query,
    page,
  );
  const headingRef = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  // A new search always starts at page 1 and does not add a history entry.
  const search = useCallback(
    (next) => {
      if (next === query) return;
      setSearchParams(next ? { q: next } : {}, { replace: true });
    },
    [query, setSearchParams],
  );

  const goToPage = (next) => {
    // The pager is hidden while loading, so keep keyboard focus on the page.
    headingRef.current?.focus({ preventScroll: true });
    const params = {};
    if (query) params.q = query;
    if (next > 1) params.page = String(next);
    setSearchParams(params);
  };

  let announcement = "";
  if (!loading && !error) {
    if (users.length === 0) announcement = "No users found.";
    else if (users.length === 1) announcement = "1 user shown.";
    else announcement = `${users.length} users shown.`;
  }

  let content;
  if (loading) {
    content = (
      <LoadingState label="Loading users..." className={GRID}>
        {Array.from({ length: 6 }, (_, index) => (
          <UserCardSkeleton key={index} />
        ))}
      </LoadingState>
    );
  } else if (error) {
    content = (
      <ErrorState variant="card" noun="Users" error={error} onRetry={retry} />
    );
  } else if (users.length === 0) {
    let message = "There are no users yet.";
    if (page > 1) message = "There are no users on this page.";
    else if (query) message = `No users match "${query}".`;

    content = (
      <Card className="flex flex-col items-center gap-3 px-6 py-12 text-center">
        <EmptyState message={message} className="max-w-full wrap-break-words" />
        {page > 1 ? (
          <Button variant="secondary" onClick={() => goToPage(1)}>
            Back to first page
          </Button>
        ) : (
          query && (
            <Button variant="secondary" onClick={() => search("")}>
              Clear search
            </Button>
          )
        )}
      </Card>
    );
  } else {
    content = (
      <>
        <ul className={GRID}>
          {users.map((item) => (
            <li key={item.username} className="min-w-0">
              <UserCard user={item} />
            </li>
          ))}
        </ul>

        <nav aria-label="Pagination" className="flex justify-center gap-3">
          <Button
            variant="secondary"
            disabled={page === 1}
            onClick={() => goToPage(page - 1)}
          >
            <ChevronLeft size={16} aria-hidden="true" />
            Previous
          </Button>
          <Button
            variant="secondary"
            disabled={!hasNextPage || page === MAX_PAGE}
            onClick={() => goToPage(page + 1)}
          >
            Next
            <ChevronRight size={16} aria-hidden="true" />
          </Button>
        </nav>
      </>
    );
  }

  return (
    <MainLayout username={user?.name}>
      <div className="space-y-6">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-semibold text-fg focus:outline-none"
        >
          Users
        </h1>
        <div className="max-w-md">
          <UserSearchBox query={query} onSearch={search} />
        </div>
        <p role="status" className="sr-only">
          {announcement}
        </p>
        {content}
      </div>
    </MainLayout>
  );
}

export default Users;
