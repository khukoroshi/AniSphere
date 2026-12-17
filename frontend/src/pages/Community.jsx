import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import Badge from "../components/common/Badge";
import Button from "../components/common/Button";
import Card from "../components/common/Card";
import ConfirmDialog from "../components/common/ConfirmDialog";
import Skeleton from "../components/common/Skeleton";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/StateBlocks";
import { useAuth } from "../context/useAuth";
import PostCard, { PostCardSkeleton } from "../features/community/PostCard";
import PostComposer from "../features/community/PostComposer";
import usePostFeed from "../features/community/usePostFeed";
import { toActionMessage } from "../features/profile/profileErrors";
import MainLayout from "../layouts/MainLayout";
import api from "../services/api";

const TAB_BASE =
  "inline-flex min-h-11 shrink-0 items-center rounded-md border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";
const TAB_ACTIVE = "border-accent-emphasis bg-accent-emphasis text-on-accent";
const TAB_IDLE = "border-border bg-canvas text-fg hover:border-border-strong";

const TABS = [
  { key: "all", label: "All", to: "/community" },
  { key: "following", label: "Following", to: "/community?tab=following" },
];

function moreErrorMessage(error) {
  if (error.status === 429) {
    return error.message ?? "Too many requests. Try again later.";
  }
  if (error.status === null) {
    return "Can't reach the server. Check your internet connection.";
  }
  return "Couldn't load more posts. Try again.";
}

function CommunityFeed({ tab, isAuthenticated }) {
  const feed = usePostFeed(tab);
  const { removePost } = feed;
  const headingRef = useRef(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const closeDialog = () => {
    setDeleteTarget(null);
    setDeleteError("");
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    const { id } = deleteTarget;

    setDeleting(true);
    setDeleteError("");
    try {
      await api.delete(`/posts/${id}`);
      removePost(id);
      closeDialog();
      // The card is gone, so move focus to the section heading.
      requestAnimationFrame(() => headingRef.current?.focus());
    } catch (err) {
      if (err.response?.status === 404) {
        // Already deleted somewhere else: just remove it from the list.
        removePost(id);
        closeDialog();
        requestAnimationFrame(() => headingRef.current?.focus());
      } else {
        setDeleteError(
          toActionMessage(err) ?? "Couldn't delete the post. Try again.",
        );
      }
    } finally {
      setDeleting(false);
    }
  };

  let content;
  if (feed.loading) {
    content = (
      <LoadingState label="Loading posts..." className="space-y-4">
        <PostCardSkeleton />
        <PostCardSkeleton />
        <PostCardSkeleton />
      </LoadingState>
    );
  } else if (feed.error) {
    content = (
      <ErrorState
        variant="card"
        noun="Posts"
        error={feed.error}
        forbiddenMessage="You can't view this feed."
        onRetry={feed.retry}
      />
    );
  } else if (feed.posts.length === 0) {
    content = (
      <Card className="px-6 py-12 text-center">
        <EmptyState
          message={
            tab === "following"
              ? "No posts from people you follow yet. Follow people from their profiles to see their posts here."
              : "No posts yet. Be the first to share something."
          }
        />
      </Card>
    );
  } else {
    content = (
      <>
        <ul aria-label="Posts" className="space-y-4">
          {feed.posts.map((post) => (
            <li key={post.id}>
              <PostCard
                post={post}
                onLikeChange={feed.updatePost}
                onCommentsChange={feed.updatePost}
                onDelete={setDeleteTarget}
              />
            </li>
          ))}
        </ul>

        <p role="status" className="sr-only">
          {feed.loadingMore ? "Loading more posts..." : ""}
        </p>

        {feed.moreError && (
          <p
            role="alert"
            className="text-center text-sm font-medium text-danger"
          >
            {moreErrorMessage(feed.moreError)}
          </p>
        )}

        {feed.hasNextPage ? (
          <div className="flex justify-center">
            <Button
              variant="secondary"
              loading={feed.loadingMore}
              onClick={feed.loadMore}
            >
              {feed.moreError ? "Try again" : "Load more"}
            </Button>
          </div>
        ) : (
          <p className="text-center text-sm text-muted">
            You've reached the end.
          </p>
        )}
      </>
    );
  }

  return (
    <>
      <PostComposer
        isAuthenticated={isAuthenticated}
        onCreated={feed.addPost}
      />

      <section className="space-y-4">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-lg font-semibold text-fg focus:outline-none"
        >
          Posts
        </h2>

        {isAuthenticated && (
          <nav aria-label="Feed tabs">
            <div className="flex gap-2">
              {TABS.map(({ key, label, to }) => (
                <Link
                  key={key}
                  to={to}
                  replace
                  aria-current={key === tab ? "page" : undefined}
                  className={`${TAB_BASE} ${key === tab ? TAB_ACTIVE : TAB_IDLE}`}
                >
                  {label}
                </Link>
              ))}
            </div>
          </nav>
        )}

        {content}
      </section>

      <ConfirmDialog
        open={deleteTarget !== null}
        danger
        title="Delete this post?"
        message="This permanently deletes your post along with its likes and comments. This can't be undone."
        confirmLabel="Delete"
        loading={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={closeDialog}
      />
    </>
  );
}

function Community() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();

  // ?tab=following is only valid when logged in; anything else means "all".
  const tab =
    searchParams.get("tab") === "following" && isAuthenticated
      ? "following"
      : "all";

  return (
    <MainLayout username={user?.name}>
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <section className="rounded-md border border-border bg-subtle p-5 sm:p-8">
          <Badge tone="accent">Community</Badge>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-fg sm:text-4xl">
            Talk about anime with other fans.
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted sm:text-base">
            Share what you are watching and like posts from other users.
          </p>
        </section>

        {authLoading ? (
          <LoadingState label="Loading...">
            <Skeleton className="h-40 w-full" />
          </LoadingState>
        ) : (
          // key: remount (refetch) when the user logs in or out.
          <CommunityFeed
            key={isAuthenticated ? "auth" : "guest"}
            tab={tab}
            isAuthenticated={isAuthenticated}
          />
        )}
      </div>
    </MainLayout>
  );
}

export default Community;
