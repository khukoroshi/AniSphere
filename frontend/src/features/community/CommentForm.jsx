import { useEffect, useRef, useState } from "react";

import Button from "../../components/common/Button";
import Textarea from "../../components/common/Textarea";
import { toCommentError } from "./useComments";

const MAX_LENGTH = 500;

/*
 * onSubmit(content) must throw on failure. Returning false means "published
 * but not visible in the list yet" (more pages exist).
 */
function CommentForm({
  label,
  placeholder,
  submitLabel = "Comment",
  autoFocus = false,
  onSubmit,
  onCancel,
}) {
  const textareaRef = useRef(null);
  const submittingRef = useRef(false);

  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (autoFocus) textareaRef.current?.focus();
  }, [autoFocus]);

  const canSubmit = content.trim().length > 0;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = content.trim();
    if (!trimmed || submittingRef.current) return;

    submittingRef.current = true;
    setSubmitting(true);
    setError("");
    setNotice("");

    try {
      const visible = await onSubmit(trimmed);
      setContent("");
      setNotice(
        visible === false
          ? "Your comment is published. Load more comments to see it."
          : "Your comment is published.",
      );
    } catch (err) {
      // The draft stays in the form so nothing is lost.
      setError(
        toCommentError(err, "Couldn't publish your comment. Try again."),
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-2">
      <Textarea
        ref={textareaRef}
        label={label}
        placeholder={placeholder}
        rows={3}
        maxLength={MAX_LENGTH}
        showCount
        value={content}
        readOnly={submitting}
        onChange={(event) => {
          setContent(event.target.value);
          setNotice("");
        }}
      />
      {error && (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
      <p role="status" className={notice ? "text-sm text-success" : "sr-only"}>
        {notice}
      </p>
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button variant="secondary" disabled={submitting} onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={submitting} disabled={!canSubmit}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

export default CommentForm;
