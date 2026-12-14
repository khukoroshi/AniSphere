import { useEffect, useId, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import Button from "../../components/common/Button";
import { Heart } from "../../components/common/icons";
import { useAuth } from "../../context/useAuth";
import cx from "../../utils/cx";
import { useFavorites } from "./useFavorites";

const MESSAGE_MS = 6000;

/*
 * appearance="button": full-width Button (AnimeHero).
 * appearance="icon":   small icon button (EditAnimeModal header).
 * onImage:             icon sits on a dark photo scrim, so use white
 *                      (the same exception DESIGN.md allows for the modal header).
 * The heart saves straight to the API; it never touches any parent form.
 */
function FavoriteButton({
  externalId,
  name = "",
  appearance = "button",
  onImage = false,
  className = "",
}) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    isFavorite,
    isPending,
    loading: listLoading,
    error: listError,
    limit,
    add,
    remove,
    refresh,
  } = useFavorites();

  const messageId = useId();
  const [message, setMessage] = useState("");
  const timer = useRef(null);
  const buttonRef = useRef(null);
  const restoreFocus = useRef(false);

  const favorite = isFavorite(externalId);
  const busy = isPending(externalId);
  const disabled = busy || listLoading || authLoading;
  // Fixed name + aria-pressed: the pressed state says on/off.
  const label = name ? `Favorite ${name}` : "Favorite";

  useEffect(() => () => clearTimeout(timer.current), []);

  // A disabled button loses keyboard focus: give it back when the request ends.
  useEffect(() => {
    if (!busy && restoreFocus.current) {
      restoreFocus.current = false;
      buttonRef.current?.focus();
    }
  }, [busy]);

  const clearMessage = () => {
    clearTimeout(timer.current);
    setMessage("");
  };

  const showMessage = (text) => {
    clearTimeout(timer.current);
    setMessage(text);
    timer.current = setTimeout(() => setMessage(""), MESSAGE_MS);
  };

  const handleClick = async () => {
    // Same behavior as the add buttons in AnimeHero: go to login, no request.
    if (!isAuthenticated) {
      navigate("/login", {
        state: { from: location.pathname + location.search },
      });
      return;
    }

    clearMessage();

    // The list never loaded, so the heart state is unknown: retry loading.
    if (listError) {
      refresh();
      showMessage("Couldn't load your favorites. Please try again.");
      return;
    }

    restoreFocus.current = true;

    try {
      if (favorite) {
        await remove(externalId);
      } else {
        await add(externalId);
      }
    } catch (err) {
      if (err.status === 409) {
        showMessage(
          `You can have at most ${limit} favorite anime. Remove one to add another.`,
        );
        refresh();
      } else if (err.status === 429) {
        showMessage(err.message);
      } else {
        showMessage("Couldn't update your favorites. Please try again.");
      }
    }
  };

  const icon = (
    <Heart
      size={18}
      aria-hidden="true"
      fill={favorite ? "currentColor" : "none"}
    />
  );

  // Always in the DOM so screen readers announce text changes.
  const status = (
    <span
      id={messageId}
      aria-live="polite"
      className={
        message
          ? "pointer-events-none absolute top-full right-0 z-20 mt-2 w-56 max-w-[80vw] rounded-md border border-border bg-canvas px-2 py-1 text-left text-xs font-medium text-fg shadow-md"
          : "sr-only"
      }
    >
      {message}
    </span>
  );

  if (appearance === "icon") {
    return (
      <span className={cx("relative inline-flex", className)}>
        <button
          ref={buttonRef}
          type="button"
          aria-pressed={favorite}
          aria-label={label}
          disabled={disabled}
          onClick={handleClick}
          className={cx(
            "inline-flex size-11 items-center justify-center rounded-md disabled:cursor-not-allowed disabled:opacity-60 lg:size-8",
            onImage
              ? cx(
                  "focus-ring-on-image hover:bg-white/15",
                  favorite ? "text-white" : "text-white/70 hover:text-white",
                )
              : cx(
                  "focus-visible:outline-2 focus-visible:outline-accent hover:bg-border/40",
                  favorite ? "text-danger" : "text-muted hover:text-fg",
                ),
          )}
        >
          {icon}
        </button>
        {status}
      </span>
    );
  }

  return (
    <span className={cx("relative flex-1", className)}>
      <Button
        ref={buttonRef}
        type="button"
        variant="secondary"
        aria-pressed={favorite}
        aria-label={label}
        disabled={disabled}
        onClick={handleClick}
        className={cx("w-full px-0", favorite ? "text-danger" : "text-muted")}
      >
        {icon}
      </Button>
      {status}
    </span>
  );
}

export default FavoriteButton;
