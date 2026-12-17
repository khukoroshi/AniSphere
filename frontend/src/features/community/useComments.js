import { useCallback, useEffect, useRef, useState } from "react";
import api from "../../services/api";
import { toActionMessage, toLoadError } from "../profile/profileErrors";

const PAGE_SIZE = 20;

function mergeUnique(current, incoming) {
  const seen = new Set(current.map((item) => item.id));
  return [...current, ...incoming.filter((item) => !seen.has(item.id))];
}

// Message for a failed "add comment" request (400/403/404/409/429/network).
export function toCommentError(err, fallback) {
  const status = err.response?.status;
  if (status === 404) return "This post or comment is no longer available.";
  if (status === 409) {
    return err.response?.data?.message ?? "This comment has too many replies.";
  }
  return toActionMessage(err) ?? fallback;
}

export function moreCommentsMessage(error) {
  if (error.status === 429) {
    return error.message ?? "Too many requests. Try again later.";
  }
  if (error.status === null) {
    return "Can't reach the server. Check your internet connection.";
  }
  return "Couldn't load more comments. Try again.";
}

// comments = top-level comments (oldest first), each with its `replies`.
export default function useComments(postId) {
  const path = `/posts/${postId}/comments`;

  const [comments, setComments] = useState([]);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [moreError, setMoreError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Bumped on every (re)load so late "load more" responses are dropped.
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
        setComments(mergeUnique([], response.data.data ?? []));
        setPage(1);
        setHasNextPage(response.data.meta?.hasNextPage ?? false);
      } catch (err) {
        if (ignore) return;
        setComments([]);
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
      setComments((list) => mergeUnique(list, response.data.data ?? []));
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

  /*
   * Returns true if the comment is now visible in the list.
   * A new top-level comment is the newest one, so while more pages exist it
   * would appear out of order: it is not inserted (false) and shows up
   * after "Load more" reaches the end.
   */
  const addComment = useCallback(
    (comment) => {
      if (comment.parentCommentId !== null) {
        setComments((list) =>
          list.map((item) =>
            item.id === comment.parentCommentId
              ? {
                  ...item,
                  replies: [
                    ...item.replies.filter((reply) => reply.id !== comment.id),
                    comment,
                  ],
                }
              : item,
          ),
        );
        return true;
      }
      if (hasNextPage) return false;
      setComments((list) => mergeUnique(list, [comment]));
      return true;
    },
    [hasNextPage],
  );

  // Removes a top-level comment (with its replies) or a single reply.
  const removeComment = useCallback((id) => {
    setComments((list) =>
      list
        .filter((item) => item.id !== id)
        .map((item) => ({
          ...item,
          replies: item.replies.filter((reply) => reply.id !== id),
        })),
    );
  }, []);

  return {
    comments,
    loading,
    loadingMore,
    error,
    moreError,
    hasNextPage,
    loadMore,
    retry,
    addComment,
    removeComment,
  };
}
