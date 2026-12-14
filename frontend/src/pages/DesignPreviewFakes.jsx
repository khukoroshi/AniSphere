import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AuthContext } from "../context/AuthContext";
import { FavoritesContext } from "../features/favorites/FavoritesContext";

// Preview-only fakes: no API calls, production providers stay untouched.
const noop = () => {};
const DELAY_MS = 600;
const PENDING_ID = 99; // this id is always "pending"
const LIMIT = 10;

const FAILURES = {
  409: { status: 409, message: "You can have at most 10 favorite anime" },
  429: { status: 429, message: "Too many requests. Try again in 30 seconds." },
  network: { status: null, message: "Network Error" },
};

// Only the fields FavoriteButton reads (isAuthenticated, loading) plus the usual ones.
const AUTH_VALUE = {
  user: { id: 1, name: "preview", email: "preview@example.com" },
  isAuthenticated: true,
  loading: false,
  login: noop,
  logout: noop,
};

function PreviewFavorites({ failMode, children }) {
  const failRef = useRef(failMode);
  useEffect(() => {
    failRef.current = failMode;
  }, [failMode]);

  const [ids, setIds] = useState([3]); // id 3 starts as favorite
  const [pending, setPending] = useState([]);
  const inFlight = useRef(new Set());

  const run = useCallback(async (id, apply) => {
    if (inFlight.current.has(id)) return null;
    inFlight.current.add(id);
    setPending((prev) => [...prev, id]);

    try {
      await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
      const failure = FAILURES[failRef.current];
      if (failure) {
        const error = new Error(failure.message);
        error.status = failure.status;
        throw error;
      }
      setIds(apply);
      return { externalId: id };
    } finally {
      inFlight.current.delete(id);
      setPending((prev) => prev.filter((item) => item !== id));
    }
  }, []);

  const add = useCallback(
    (externalId) => {
      const id = Number(externalId);
      return run(id, (list) => (list.includes(id) ? list : [...list, id]));
    },
    [run],
  );

  const remove = useCallback(
    (externalId) => {
      const id = Number(externalId);
      return run(id, (list) => list.filter((item) => item !== id));
    },
    [run],
  );

  const isFavorite = useCallback(
    (externalId) => ids.includes(Number(externalId)),
    [ids],
  );

  const isPending = useCallback(
    (externalId) =>
      Number(externalId) === PENDING_ID || pending.includes(Number(externalId)),
    [pending],
  );

  const value = useMemo(
    () => ({
      items: ids.map((externalId) => ({ externalId })),
      limit: LIMIT,
      count: ids.length,
      loading: false,
      error: "",
      isFavorite,
      isPending,
      add,
      remove,
      refresh: noop,
    }),
    [ids, isFavorite, isPending, add, remove],
  );

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
}

export default function PreviewProviders({ failMode, children }) {
  return (
    <AuthContext.Provider value={AUTH_VALUE}>
      <PreviewFavorites failMode={failMode}>{children}</PreviewFavorites>
    </AuthContext.Provider>
  );
}
