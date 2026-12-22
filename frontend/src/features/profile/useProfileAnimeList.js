import { useCallback, useEffect, useState } from "react";

import { useAuth } from "../../context/useAuth";
import { getProfileAnimeList } from "./profileApi";
import { toListItem } from "./publicAnimeAdapter";
import { toLoadError } from "./profileErrors";

// Lives outside the hook so it survives unmounts. Cleared on page reload.
const cache = new Map();

function useProfileAnimeList(username, enabled, { limit, maxAge } = {}) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({
    key: null,
    items: [],
    total: 0,
    error: null,
  });

  const active = enabled && Boolean(username);
  const requestKey = `${attempt}:${userId ?? "anon"}:${username}`;

  useEffect(() => {
    if (!active) return;

    const controller = new AbortController();
    const cacheKey = `${userId ?? "anon"}:${username}:${limit ?? "all"}`;
    const cached = maxAge ? cache.get(cacheKey) : undefined;

    const request =
      cached && Date.now() - cached.at < maxAge
        ? Promise.resolve(cached.data)
        : getProfileAnimeList(username, {
            signal: controller.signal,
            limit,
          }).then((data) => {
            if (maxAge) cache.set(cacheKey, { at: Date.now(), data });
            return data;
          });

    request
      .then(({ items, total }) => {
        if (controller.signal.aborted) return;
        setResult({
          key: requestKey,
          items: items.map(toListItem),
          total,
          error: null,
        });
      })
      .catch((error) => {
        if (controller.signal.aborted || error?.code === "ERR_CANCELED") {
          return;
        }
        setResult({
          key: requestKey,
          items: [],
          total: 0,
          error: toLoadError(error),
        });
      });

    return () => controller.abort();
  }, [active, username, userId, limit, maxAge, requestKey]);

  const retry = useCallback(() => setAttempt((prev) => prev + 1), []);

  const loading = !active || result.key !== requestKey;

  return {
    loading,
    items: loading ? [] : result.items,
    total: loading ? 0 : result.total,
    error: loading ? null : result.error,
    retry,
  };
}

export default useProfileAnimeList;
