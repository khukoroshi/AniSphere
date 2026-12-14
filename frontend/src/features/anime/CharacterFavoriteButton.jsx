import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { Heart } from "../../components/common/icons";
import { useAuth } from "../../context/useAuth";
import cx from "../../utils/cx";
import { useCharacterFavorites } from "../favorites/useCharacterFavorites";

const MESSAGE_MS = 6000;
const BUBBLE_WIDTH = 224; // matches w-56
const EDGE = 8;

// null = show nothing (401: the interceptor already redirects to /login).
function toMessage(err, limit) {
  switch (err.status) {
    case 401:
      return null;
    case 403:
      return "Your session is invalid. Reload the page and try again.";
    case 409:
      return `You can have at most ${limit} favorite characters. Remove one to add another.`;
    case 404:
    case 429:
    case 502:
    case 504:
      return err.message;
    case null:
      return "Can't reach the server. Check your connection and try again.";
    default:
      return "Couldn't update your favorites. Please try again.";
  }
}

// The heart saves straight to the API. The hit area is extended to 44px
// with the after: element.
function CharacterFavoriteButton({ externalId, name }) {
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
  } = useCharacterFavorites();

  const [bubble, setBubble] = useState(null); // { text, left, top|bottom }
  const timer = useRef(null);
  const buttonRef = useRef(null);
  const restoreFocus = useRef(false);

  const favorite = isFavorite(externalId);
  const busy = isPending(externalId);
  const disabled = busy || listLoading || authLoading;
  const label = `Favorite ${name}`;
  // const label = favorite
  //   ? `Remove ${name} from favorites`
  //   : `Add ${name} to favorites`;

  useEffect(() => () => clearTimeout(timer.current), []);

  // The bubble is position: fixed, so it would float away from its heart.
  // Close it on scroll (any scroll container) and on resize.
  const bubbleOpen = bubble !== null;
  useEffect(() => {
    if (!bubbleOpen) return undefined;

    const hide = () => {
      clearTimeout(timer.current);
      setBubble(null);
    };

    window.addEventListener("scroll", hide, { capture: true, passive: true });
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("scroll", hide, { capture: true });
      window.removeEventListener("resize", hide);
    };
  }, [bubbleOpen]);

  // A disabled button loses keyboard focus: give it back when the request ends.
  useEffect(() => {
    if (!busy && restoreFocus.current) {
      restoreFocus.current = false;
      buttonRef.current?.focus();
    }
  }, [busy]);

  const clearMessage = () => {
    clearTimeout(timer.current);
    setBubble(null);
  };

  const showMessage = (text) => {
    clearTimeout(timer.current);

    const rect = buttonRef.current?.getBoundingClientRect();
    const left = rect
      ? Math.max(
          EDGE,
          Math.min(rect.left, window.innerWidth - BUBBLE_WIDTH - EDGE),
        )
      : EDGE;
    const nearBottom = rect ? rect.bottom > window.innerHeight - 96 : false;
    const place = rect
      ? nearBottom
        ? { bottom: window.innerHeight - rect.top + EDGE }
        : { top: rect.bottom + EDGE }
      : { top: EDGE };

    setBubble({ text, left, ...place });
    timer.current = setTimeout(() => setBubble(null), MESSAGE_MS);
  };

  const handleClick = async () => {
    // Guest: go to login, no request (same as the anime heart).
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
      if (err.status === 409) refresh();
      const text = toMessage(err, limit);
      if (text) showMessage(text);
    }
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-pressed={favorite}
        disabled={disabled}
        onClick={handleClick}
        className={cx(
          "group absolute bottom-1 right-1 z-10 inline-flex size-6 items-center justify-center rounded-full bg-canvas transition-colors after:absolute after:-inset-2.5 hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none",
          favorite ? "text-danger" : "text-muted",
        )}
      >
        <Heart
          size={14}
          aria-hidden="true"
          className={cx(
            "transition-colors motion-reduce:transition-none",
            favorite
              ? "fill-danger"
              : "fill-transparent group-hover:fill-danger",
          )}
        />
      </button>

      {/* Screen readers: always in the DOM so text changes are announced. */}
      <span aria-live="polite" className="sr-only">
        {bubble?.text}
      </span>

      {/* Visible copy: fixed, so the card's overflow-hidden cannot clip it. */}
      {bubble && (
        <span
          aria-hidden="true"
          style={{ left: bubble.left, top: bubble.top, bottom: bubble.bottom }}
          className="pointer-events-none fixed z-50 w-56 max-w-[calc(100vw-1rem)] rounded-md border border-border bg-canvas px-2 py-1 text-left text-xs font-medium text-fg shadow-md"
        >
          {bubble.text}
        </span>
      )}
    </>
  );
}

export default CharacterFavoriteButton;
