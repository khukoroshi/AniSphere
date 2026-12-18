import { useId, useState } from "react";
import { Link } from "react-router-dom";
// ...impor lain tetap...
import cx from "../../utils/cx";
import CommentSection from "./CommentSection";

import Avatar from "../../components/common/Avatar";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import { MessagesSquare } from "../../components/common/icons";
import Skeleton from "../../components/common/Skeleton";
import { formatIsoDate } from "../../utils/formatDate";
import { formatNumber } from "../../utils/formatNumber";
import LikeButton from "./LikeButton";

export function PostCardSkeleton() {
  return (
    <Card className="space-y-3 p-4">
      <div className="flex items-center gap-3">
        <Skeleton className="size-9" />
        <Skeleton className="h-4 w-40" />
      </div>
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="h-11 w-24" />
    </Card>
  );
}

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

// Post text is plain text (PRD rule 11): never HTML. Line breaks are kept.
function PostCard({ post, onLikeChange, onCommentsChange, onDelete }) {
  const { author, anime } = post;
  const comments = post.commentsCount;
  const [commentsOpen, setCommentsOpen] = useState(false);
  const panelId = useId();
  const countId = `${panelId}-count`;

  const handleCommentsChange = (delta) =>
    onCommentsChange?.(post.id, (current) => ({
      commentsCount: Math.max(0, current.commentsCount + delta),
    }));

  return (
    <Card as="article" className="p-4">
      <div className="flex items-start gap-3">
        <Link
          to={`/u/${encodeURIComponent(author.username)}`}
          className={`flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-md ${FOCUS}`}
        >
          <span aria-hidden="true">
            <Avatar
              src={author.avatarUrl}
              name={author.displayName}
              size="md"
              decorative
            />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-fg">
              {author.displayName}
            </span>
            <span className="block truncate text-xs text-muted">
              @{author.username}
            </span>
          </span>
        </Link>
        <time
          dateTime={post.createdAt}
          className="shrink-0 pt-1 text-xs text-muted"
        >
          {formatIsoDate(post.createdAt)}
        </time>
      </div>
      <p className="mt-3 whitespace-pre-wrap wrap-break-words text-sm leading-6 text-fg">
        {post.content}
      </p>
      {anime && (
        <Link
          to={`/anime/${anime.externalId}`}
          className={`mt-3 flex min-h-18 items-center gap-3 overflow-hidden rounded-md border border-border bg-canvas hover:border-border-strong ${FOCUS}`}
        >
          {anime.imgUrl ? (
            <img
              src={anime.imgUrl}
              alt=""
              loading="lazy"
              width="48"
              height="72"
              className="h-18 w-12 shrink-0 object-cover"
            />
          ) : (
            <span className="flex h-18 w-12 shrink-0 items-center justify-center bg-border/60 text-[10px] text-muted">
              No image
            </span>
          )}
          <span className="min-w-0 flex-1 py-1.5 pr-3">
            <span className="block text-xs text-muted">Linked anime</span>
            <span className="line-clamp-2 block wrap-break-words text-sm font-medium text-fg">
              {anime.title}
            </span>
            <span className="block text-xs text-muted">{anime.type}</span>
          </span>
        </Link>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-2">
        <LikeButton post={post} onChange={onLikeChange} />
        <button
          type="button"
          aria-expanded={commentsOpen}
          aria-controls={commentsOpen ? panelId : undefined}
          aria-describedby={countId}
          aria-label={`Comments on post by ${author.displayName}`}
          onClick={() => setCommentsOpen((open) => !open)}
          className={cx(
            "inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-sm lg:min-h-9",
            "hover:bg-border/40 focus-visible:outline-2 focus-visible:outline-accent",
            commentsOpen ? "text-fg" : "text-muted hover:text-fg",
          )}
        >
          <MessagesSquare size={18} aria-hidden="true" />
          <span className="tabular-nums">{formatNumber(comments)}</span>
          <span id={countId} className="sr-only">
            {comments === 1 ? "comment" : "comments"}
          </span>
        </button>
        {post.isOwner && (
          <Button
            variant="danger"
            size="sm"
            className="ml-auto"
            aria-label="Delete your post"
            onClick={() => onDelete(post)}
          >
            Delete
          </Button>
        )}
      </div>
      {commentsOpen && (
        <CommentSection
          id={panelId}
          post={post}
          onCountChange={handleCommentsChange}
        />
      )}
    </Card>
  );
}

export default PostCard;
