import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { Heart } from "../../components/common/icons";
import { useAuth } from "../../context/useAuth";
import api from "../../services/api";
import cx from "../../utils/cx";
import { formatNumber } from "../../utils/formatNumber";
import { toActionMessage } from "../profile/profileErrors";

/*
 * Fixed accessible name + aria-pressed (DESIGN.md section 7).
 * Optimistic update, rolled back if the request fails.
 * aria-disabled (not disabled) while pending, so keyboard focus is kept.
 */
function LikeButton({ post, onChange }) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const pendingRef = useRef(false);

  const liked = post.likedByMe;
  const count = post.likesCount;

  const handleClick = async () => {
    if (!isAuthenticated) {
      navigate("/login", {
        state: { from: location.pathname + location.search },
      });
      return;
    }
    if (pendingRef.current) return;

    pendingRef.current = true;
    setPending(true);
    setMessage("");

    const previous = { likedByMe: liked, likesCount: count };
    const nextLiked = !liked;
    onChange(post.id, {
      likedByMe: nextLiked,
      likesCount: Math.max(0, count + (nextLiked ? 1 : -1)),
    });

    try {
      const response = nextLiked
        ? await api.post(`/posts/${post.id}/like`)
        : await api.delete(`/posts/${post.id}/like`);
      const { isLiked, likesCount } = response.data.data;
      onChange(post.id, { likedByMe: isLiked, likesCount });
    } catch (err) {
      onChange(post.id, previous);
      setMessage(
        toActionMessage(err) ?? "Couldn't update your like. Please try again.",
      );
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  };

  return (
    <span className="inline-flex flex-wrap items-center gap-x-2">
      <button
        type="button"
        aria-pressed={liked}
        aria-label={`Like post by ${post.author.displayName}`}
        aria-disabled={pending || undefined}
        onClick={handleClick}
        className={cx(
          "inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-md px-2 text-sm lg:min-h-9",
          "hover:bg-border/40 aria-disabled:cursor-not-allowed aria-disabled:opacity-60",
          "focus-visible:outline-2 focus-visible:outline-accent",
          liked ? "text-danger" : "text-muted hover:text-fg",
        )}
      >
        <Heart
          size={18}
          aria-hidden="true"
          fill={liked ? "currentColor" : "none"}
        />
        <span className="tabular-nums">
          {formatNumber(count)}
          <span className="sr-only"> {count === 1 ? "like" : "likes"}</span>
        </span>
      </button>
      {/* Always in the DOM so screen readers announce the error. */}
      <span
        aria-live="polite"
        className={message ? "text-xs font-medium text-danger" : "sr-only"}
      >
        {message}
      </span>
    </span>
  );
}

export default LikeButton;
