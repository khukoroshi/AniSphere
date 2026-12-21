import { useEffect, useRef, useState } from "react";
import Input from "../../components/common/Input";
import { X } from "../../components/common/icons";

const DEBOUNCE_MS = 400;
export const MAX_QUERY_LENGTH = 30;

export default function UserSearchBox({ query, onSearch }) {
  const inputRef = useRef(null);
  const [text, setText] = useState(query);
  const [previousQuery, setPreviousQuery] = useState(query);

  // The URL changed from outside (Back, header link, "Clear search").
  if (query !== previousQuery) {
    setPreviousQuery(query);
    if (query !== text.trim()) setText(query);
  }

  useEffect(() => {
    const next = text.trim();
    if (next === query) return undefined;
    const timer = setTimeout(() => onSearch(next), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text, query, onSearch]);

  const handleSubmit = (event) => {
    event.preventDefault();
    onSearch(text.trim());
  };

  const handleClear = () => {
    setText("");
    onSearch("");
    inputRef.current?.focus();
  };

  return (
    <form role="search" aria-label="Users" onSubmit={handleSubmit}>
      <Input
        ref={inputRef}
        type="search"
        label="Search users"
        placeholder="Name or username"
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={MAX_QUERY_LENGTH}
        enterKeyHint="search"
        autoComplete="off"
        className="[&_input]:pr-11 [&_input::-webkit-search-cancel-button]:appearance-none"
        endAdornment={
          text && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear search text"
              className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-md text-muted hover:text-fg focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
            >
              <X size={16} aria-hidden="true" />
            </button>
          )
        }
      />
    </form>
  );
}
