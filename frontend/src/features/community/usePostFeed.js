import { useCallback, useEffect, useRef, useState } from "react";
import api from "../../services/api";
import { toLoadError } from "../profile/profileErrors";

const PAGE_SIZE = 20;

// Appends `incoming` to `current`, skipping ids that are already there.
function mergeUnique(current, incoming) {
  const seen = new Set(current.map((post) => post.id));
  return [...current, ...incoming.filter((post) => !seen.has(post.id))];
}

export default function usePostFeed(tab) {
  const path = tab === "following" ? "/posts/following" : "/posts";

  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [moreError, setMoreError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Bumped on every tab change/retry so late "load more" responses are dropped.
  const generation = useRef(0);

  useEffect(() => {
    let ignore = false;
    generation.current += 1;

    const fetchFirstPage = async () => {
      setLoading(true);
      setLoadingMore(false);
      setError(null);
      setMoreError(null);

      try {
        const response = await api.get(path, {
          params: { page: 1, limit: PAGE_SIZE },
        });
        if (ignore) return;
        setPosts(mergeUnique([], response.data.data ?? []));
        setPage(1);
        setHasNextPage(response.data.meta?.hasNextPage ?? false);
      } catch (err) {
        if (ignore) return;
        setPosts([]);
        setError(toLoadError(err));
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    fetchFirstPage();

    return () => {
      ignore = true;
    };
  }, [path, reloadKey]);

  const loadMore = useCallback(async () => {
    if (loading || loadingMore || !hasNextPage) return;

    const current = generation.current;
    const nextPage = page + 1;
    setLoadingMore(true);
    setMoreError(null);

    try {
      const response = await api.get(path, {
        params: { page: nextPage, limit: PAGE_SIZE },
      });
      if (current !== generation.current) return;
      setPosts((list) => mergeUnique(list, response.data.data ?? []));
      setPage(nextPage);
      setHasNextPage(response.data.meta?.hasNextPage ?? false);
    } catch (err) {
      if (current !== generation.current) return;
      setMoreError(toLoadError(err));
    } finally {
      if (current === generation.current) setLoadingMore(false);
    }
  }, [loading, loadingMore, hasNextPage, page, path]);

  const retry = useCallback(() => setReloadKey((key) => key + 1), []);

  // A new post goes to the top; a duplicate id is removed first.
  const addPost = useCallback((post) => {
    setPosts((list) => [post, ...list.filter((item) => item.id !== post.id)]);
  }, []);

  const updatePost = useCallback((id, patch) => {
    setPosts((list) =>
      list.map((post) => {
        if (post.id !== id) return post;
        const next = typeof patch === "function" ? patch(post) : patch;
        return { ...post, ...next };
      }),
    );
  }, []);

  const removePost = useCallback((id) => {
    setPosts((list) => list.filter((post) => post.id !== id));
  }, []);

  return {
    posts,
    loading,
    loadingMore,
    error,
    moreError,
    hasNextPage,
    loadMore,
    retry,
    addPost,
    updatePost,
    removePost,
  };
}
