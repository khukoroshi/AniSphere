import { useCallback, useEffect, useState } from "react";
import api from "../../services/api";
import { toLoadError } from "../profile/profileErrors";

const PAGE_SIZE = 24;

export default function useUserList(query, page) {
  const [reloadKey, setReloadKey] = useState(0);
  const requestKey = JSON.stringify([query, page, reloadKey]);
  const [result, setResult] = useState({
    key: null,
    users: [],
    hasNextPage: false,
    error: null,
  });

  useEffect(() => {
    const controller = new AbortController();

    const fetchUsers = async () => {
      try {
        const response = await api.get("/users", {
          params: { page, limit: PAGE_SIZE, q: query || undefined },
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setResult({
          key: requestKey,
          users: response.data.data ?? [],
          hasNextPage: response.data.meta?.hasNextPage ?? false,
          error: null,
        });
      } catch (err) {
        if (controller.signal.aborted) return;
        setResult({
          key: requestKey,
          users: [],
          hasNextPage: false,
          error: toLoadError(err),
        });
      }
    };

    fetchUsers();

    return () => controller.abort();
  }, [query, page, requestKey]);

  const retry = useCallback(() => setReloadKey((key) => key + 1), []);

  // Loading until the stored result belongs to the current request.
  return { ...result, loading: result.key !== requestKey, retry };
}
