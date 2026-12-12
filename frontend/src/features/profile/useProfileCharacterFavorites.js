import { useCallback, useEffect, useState } from "react";

import { useAuth } from "../../context/useAuth";
import { getProfileFavoriteCharacters } from "./profileApi";
import { toLoadError } from "./profileErrors";

// Same pattern as useProfileFavorites (key = attempt:userId:username).
function useProfileCharacterFavorites(username, enabled) {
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

    getProfileFavoriteCharacters(username, { signal: controller.signal })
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

export default useProfileCharacterFavorites;
