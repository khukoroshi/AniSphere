import cx from "../../utils/cx";
import { LoaderCircle } from "../../components/common/icons";

export function Poster({ src, className = "" }) {
  if (!src) {
    return (
      <div
        aria-hidden="true"
        className={cx("shrink-0 rounded-md bg-border/60", className)}
      />
    );
  }
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      className={cx("shrink-0 rounded-md object-cover", className)}
    />
  );
}

export function Progress({ current, total }) {
  const hasTotal = total > 0;
  const percent = hasTotal ? Math.min(100, (current / total) * 100) : 0;

  return (
    <div>
      <span className="text-sm tabular-nums text-fg">
        {current} / {hasTotal ? total : "?"}
      </span>
      {hasTotal && (
        <div
          aria-hidden="true"
          className="mt-1 h-1.5 overflow-hidden rounded-full bg-border"
        >
          <div
            className="h-full rounded-full bg-accent"
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
    </div>
  );
}

const ICON_SIZES = {
  sm: "size-8",
  lg: "size-11",
  poster: "size-8 [@media(hover:none)]:size-11",
};

// Round icon button for use on top of a poster (white on dark scrim).
export function IconAction({
  label,
  onClick,
  loading = false,
  disabled = false,
  size = "sm",
  children,
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      onClick={onClick}
      className={cx(
        "inline-flex items-center justify-center rounded-full bg-black/75 text-white transition-colors motion-reduce:transition-none",
        "enabled:hover:bg-accent-emphasis focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
        "disabled:cursor-not-allowed disabled:opacity-60",
        ICON_SIZES[size],
      )}
    >
      {loading ? (
        <LoaderCircle
          size={16}
          aria-hidden="true"
          className="animate-spin motion-reduce:animate-none"
        />
      ) : (
        children
      )}
    </button>
  );
}
