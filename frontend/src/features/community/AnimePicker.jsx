import { useState } from "react";
import { useEffect } from "react";

import Input from "../../components/common/Input";
import { X } from "../../components/common/icons";
import api from "../../services/api";
import { formatLabel, getAnimeTitle } from "../../utils/animeLabels";
import { toActionMessage } from "../profile/profileErrors";

const DEBOUNCE_MS = 400;
const MIN_CHARS = 2;
const MAX_RESULTS = 6;

/*
 * value: { externalId, title } | null. Uses the existing catalog search.
 * Results are stored with the term they belong to, so stale results
 * never show for a newer term.
 */
function AnimePicker({ value, onChange, disabled = false }) {
  const [query, setQuery] = useState("");
  const [state, setState] = useState({ term: "", items: [], error: "" });
  const term = query.trim();
  const active = term.length >= MIN_CHARS;

  useEffect(() => {
    if (!active) return undefined;

    let ignore = false;
    const timer = setTimeout(async () => {
      try {
        const response = await api.get("/catalog/anime", {
          params: { q: term, page: 1 },
        });
        if (ignore) return;
        setState({
          term,
          items: (response.data.data ?? []).slice(0, MAX_RESULTS),
          error: "",
        });
      } catch (err) {
        if (ignore) return;
        setState({
          term,
          items: [],
          error: toActionMessage(err) ?? "Couldn't search anime. Try again.",
        });
      }
    }, DEBOUNCE_MS);

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [term, active]);

  const current = active && state.term === term ? state : null;

  const select = (item) => {
    onChange({ externalId: item.id, title: getAnimeTitle(item.title) });
    setQuery("");
  };

  if (value) {
    return (
      <div>
        <p className="text-sm font-medium text-fg">Linked anime</p>
        <div className="mt-1.5 inline-flex max-w-full items-center gap-1 rounded-full border border-border bg-canvas pl-3 text-sm text-fg">
          <span className="truncate">{value.title}</span>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(null)}
            aria-label={`Remove linked anime ${value.title}`}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Input
        label="Link an anime (optional)"
        type="search"
        value={query}
        maxLength={100}
        placeholder="Search anime..."
        disabled={disabled}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setQuery("");
        }}
      />

      {active && (
        <div className="mt-2" aria-live="polite">
          {!current ? (
            <p className="text-sm text-muted">Searching...</p>
          ) : current.error ? (
            <p role="alert" className="text-sm text-danger">
              {current.error}
            </p>
          ) : current.items.length === 0 ? (
            <p className="text-sm text-muted">No anime found.</p>
          ) : (
            <ul
              aria-label="Anime search results"
              className="divide-y divide-border overflow-hidden rounded-md border border-border bg-canvas"
            >
              {current.items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => select(item)}
                    className="flex min-h-14 w-full items-center gap-3 px-3 py-1.5 text-left hover:bg-border/40 focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    {item.coverImage?.large ? (
                      <img
                        src={item.coverImage.large}
                        alt=""
                        loading="lazy"
                        width="32"
                        height="48"
                        className="h-12 w-8 shrink-0 rounded-sm object-cover"
                      />
                    ) : (
                      <span className="h-12 w-8 shrink-0 rounded-sm bg-border/60" />
                    )}
                    <span className="min-w-0">
                      <span className="line-clamp-2 block wrap-break-words text-sm font-medium text-fg">
                        {getAnimeTitle(item.title)}
                      </span>
                      <span className="block text-xs text-muted">
                        {[formatLabel(item.format), item.seasonYear]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default AnimePicker;
