import { useId, useRef, useState } from "react";
import { Link } from "react-router-dom";

import Avatar from "../../components/common/Avatar";
import Button from "../../components/common/Button";
import { formatIsoDate } from "../../utils/formatDate";
import CommentForm from "./CommentForm";

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

// Comment text is plain text (PRD rule 11): never HTML. Line breaks are kept.
function CommentItem({ comment, isAuthenticated, onReply, onDelete }) {
  const { author } = comment;
  const isReply = comment.parentCommentId !== null;
  const canReply = isAuthenticated && !isReply;

  const formId = useId();
  const replyButtonRef = useRef(null);
  const [replying, setReplying] = useState(false);

  const closeReply = () => {
    setReplying(false);
    requestAnimationFrame(() => replyButtonRef.current?.focus());
  };

  return (
    <div>
      <div className="flex items-start gap-3">
        <Link
          to={`/u/${encodeURIComponent(author.username)}`}
          className={`flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-md ${FOCUS}`}
        >
          <span aria-hidden="true">
            <Avatar
              src={author.avatarUrl}
              name={author.displayName}
              size="sm"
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
          dateTime={comment.createdAt}
          className="shrink-0 pt-1 text-xs text-muted"
        >
          {formatIsoDate(comment.createdAt)}
        </time>
      </div>

      <p className="mt-1 whitespace-pre-wrap wrap-break-words text-sm leading-6 text-fg">
        {comment.content}
      </p>

      {(canReply || comment.canDelete) && (
        <div className="mt-1 flex flex-wrap items-center gap-2">
          {canReply && (
            <Button
              ref={replyButtonRef}
              variant="ghost"
              size="sm"
              aria-expanded={replying}
              aria-controls={replying ? formId : undefined}
              aria-label={`Reply to ${author.displayName}`}
              onClick={() => setReplying((open) => !open)}
            >
              Reply
            </Button>
          )}
          {comment.canDelete && (
            <Button
              variant="danger"
              size="sm"
              aria-label={`Delete comment by ${author.displayName}`}
              onClick={() => onDelete(comment)}
            >
              Delete
            </Button>
          )}
        </div>
      )}

      {replying && (
        <div id={formId} className="mt-2">
          <CommentForm
            label={`Reply to ${author.displayName}`}
            placeholder="Write a reply..."
            submitLabel="Reply"
            autoFocus
            onCancel={closeReply}
            onSubmit={async (content) => {
              await onReply(comment.id, content);
              closeReply();
            }}
          />
        </div>
      )}

      {comment.replies.length > 0 && (
        <ul
          aria-label={`Replies to ${author.displayName}`}
          className="mt-3 space-y-3 border-l-2 border-border pl-3 sm:pl-4"
        >
          {comment.replies.map((reply) => (
            <li key={reply.id}>
              <CommentItem
                comment={reply}
                isAuthenticated={isAuthenticated}
                onReply={onReply}
                onDelete={onDelete}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default CommentItem;
