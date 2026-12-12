import { useCallback, useEffect, useState } from "react";

import { useAuth } from "../../context/useAuth";
import { getProfileFavoriteAnime } from "./profileApi";
import { toLoadError } from "./profileErrors";

/*
 * Same pattern as useProfile: the result is stored with its request key
 * and only counts when the key matches the current request, so old data
 * never shows after the username or the logged-in identity changes.
 * Loads once when enabled (the caller decides: owner or public profile).
 */
function useProfileFavorites(username, enabled) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({
    key: null,
    items: [],
    limit: null,
    error: null,
  });

  const active = enabled && Boolean(username);
  const requestKey = `${attempt}:${userId ?? "anon"}:${username}`;

  useEffect(() => {
    if (!active) return;

    const controller = new AbortController();

    getProfileFavoriteAnime(username, { signal: controller.signal })
      .then(({ items, limit }) => {
        if (controller.signal.aborted) return;
        setResult({ key: requestKey, items, limit, error: null });
      })
      .catch((error) => {
        if (controller.signal.aborted || error?.code === "ERR_CANCELED") {
          return;
        }
        setResult({
          key: requestKey,
          items: [],
          limit: null,
          error: toLoadError(error),
        });
      });

    return () => controller.abort();
  }, [active, username, requestKey]);

  const retry = useCallback(() => setAttempt((prev) => prev + 1), []);

  const loading = !active || result.key !== requestKey;

  return {
    loading,
    items: loading ? [] : result.items,
    limit: loading ? null : result.limit,
    error: loading ? null : result.error,
    retry,
  };
}

export default useProfileFavorites;
