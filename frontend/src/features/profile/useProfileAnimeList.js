import { useCallback, useEffect, useState } from "react";

import { useAuth } from "../../context/useAuth";
import { getProfileAnimeList } from "./profileApi";
import { toListItem } from "./publicAnimeAdapter";
import { toLoadError } from "./profileErrors";

// Same pattern as useProfileFavorites (key = attempt:userId:username).
function useProfileAnimeList(username, enabled, { limit } = {}) {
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

    getProfileAnimeList(username, { signal: controller.signal, limit })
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
  }, [active, username, limit, requestKey]);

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
