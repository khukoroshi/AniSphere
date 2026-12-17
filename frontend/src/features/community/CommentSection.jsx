import { useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import Button from "../../components/common/Button";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import { LINK_BUTTON_PRIMARY } from "../../components/common/linkButtonClasses";
import Skeleton from "../../components/common/Skeleton";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/common/StateBlocks";
import { useAuth } from "../../context/useAuth";
import api from "../../services/api";
import { toActionMessage } from "../profile/profileErrors";
import CommentForm from "./CommentForm";
import CommentItem from "./CommentItem";
import useComments, { moreCommentsMessage } from "./useComments";

// onCountChange(delta) adjusts the post's commentsCount in the feed.
function CommentSection({ id, post, onCountChange }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const list = useComments(post.id);
  const { removeComment } = list;
  const headingId = useId();
  const headingRef = useRef(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const handleAdd = async (content, parentCommentId) => {
    const response = await api.post(`/posts/${post.id}/comments`, {
      content,
      ...(parentCommentId && { parentCommentId }),
    });
    const visible = list.addComment(response.data.data);
    onCountChange(1);
    return visible;
  };

  const closeDialog = () => {
    setDeleteTarget(null);
    setDeleteError("");
  };

  const finishDelete = (target) => {
    removeComment(target.id);
    // Deleting a top-level comment also removes its replies.
    onCountChange(-(1 + target.replies.length));
    closeDialog();
    // The item is gone, so move focus to the section heading.
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    const target = deleteTarget;

    setDeleting(true);
    setDeleteError("");
    try {
      await api.delete(`/posts/${post.id}/comments/${target.id}`);
      finishDelete(target);
    } catch (err) {
      if (err.response?.status === 404) {
        // Already deleted somewhere else: just remove it from the list.
        finishDelete(target);
      } else {
        setDeleteError(
          toActionMessage(err) ?? "Couldn't delete the comment. Try again.",
        );
      }
    } finally {
      setDeleting(false);
    }
  };

  let content;
  if (list.loading) {
    content = (
      <LoadingState label="Loading comments..." className="space-y-3">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-4/5" />
      </LoadingState>
    );
  } else if (list.error) {
    content =
      list.error.status === 404 ? (
        <ErrorState message="This post is no longer available." />
      ) : (
        <ErrorState noun="Comments" error={list.error} onRetry={list.retry} />
      );
  } else if (list.comments.length === 0) {
    content = (
      <EmptyState
        message={
          isAuthenticated
            ? "No comments yet. Start the conversation."
            : "No comments yet."
        }
      />
    );
  } else {
    content = (
      <>
        <ul aria-label="Comments" className="space-y-4">
          {list.comments.map((comment) => (
            <li key={comment.id}>
              <CommentItem
                comment={comment}
                isAuthenticated={isAuthenticated}
                onReply={handleAdd}
                onDelete={setDeleteTarget}
              />
            </li>
          ))}
        </ul>

        <p role="status" className="sr-only">
          {list.loadingMore ? "Loading more comments..." : ""}
        </p>

        {list.moreError && (
          <p
            role="alert"
            className="text-center text-sm font-medium text-danger"
          >
            {moreCommentsMessage(list.moreError)}
          </p>
        )}

        {list.hasNextPage && (
          <div className="flex justify-center">
            <Button
              variant="secondary"
              loading={list.loadingMore}
              onClick={list.loadMore}
            >
              {list.moreError ? "Try again" : "Load more comments"}
            </Button>
          </div>
        )}
      </>
    );
  }

  const canWrite = !list.loading && !list.error;

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="mt-3 space-y-4 border-t border-border pt-4"
    >
      <h3
        id={headingId}
        ref={headingRef}
        tabIndex={-1}
        className="text-sm font-semibold text-fg focus:outline-none"
      >
        Comments
      </h3>

      {canWrite &&
        (isAuthenticated ? (
          <CommentForm
            label="Write a comment"
            placeholder="Share your thoughts..."
            onSubmit={(text) => handleAdd(text, null)}
          />
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">Log in to join the discussion.</p>
            <Link
              to="/login"
              state={{ from: location.pathname + location.search }}
              className={LINK_BUTTON_PRIMARY}
            >
              Log in
            </Link>
          </div>
        ))}

      {content}

      <ConfirmDialog
        open={deleteTarget !== null}
        danger
        title="Delete this comment?"
        message={
          deleteTarget?.replies.length
            ? `This permanently deletes the comment and its ${deleteTarget.replies.length} ${deleteTarget.replies.length === 1 ? "reply" : "replies"}. This can't be undone.`
            : "This permanently deletes the comment. This can't be undone."
        }
        confirmLabel="Delete"
        loading={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={closeDialog}
      />
    </section>
  );
}

export default CommentSection;
