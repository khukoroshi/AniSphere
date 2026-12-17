import { useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import {
  LINK_BUTTON_PRIMARY,
  LINK_BUTTON_SECONDARY,
} from "../../components/common/linkButtonClasses";
import Textarea from "../../components/common/Textarea";
import api from "../../services/api";
import { toActionMessage } from "../profile/profileErrors";
import AnimePicker from "./AnimePicker";

const MAX_LENGTH = 1000;

function PostComposer({ isAuthenticated, onCreated }) {
  const titleId = useId();
  const location = useLocation();
  const textareaRef = useRef(null);
  const submittingRef = useRef(false);

  const [content, setContent] = useState("");
  const [anime, setAnime] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  if (!isAuthenticated) {
    return (
      <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-fg">
            Join the conversation
          </h2>
          <p className="mt-1 text-sm text-muted">
            Log in to share posts and like what others share.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/login"
            state={{ from: location.pathname + location.search }}
            className={LINK_BUTTON_PRIMARY}
          >
            Log in
          </Link>
          <Link to="/register" className={LINK_BUTTON_SECONDARY}>
            Sign up
          </Link>
        </div>
      </Card>
    );
  }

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
      const response = await api.post("/posts", {
        content: trimmed,
        ...(anime && { animeExternalId: anime.externalId }),
      });
      onCreated(response.data.data);
      setContent("");
      setAnime(null);
      setNotice("Your post is published.");
      textareaRef.current?.focus();
    } catch (err) {
      // The draft stays in the form so nothing is lost.
      setError(
        toActionMessage(err) ?? "Couldn't publish your post. Try again.",
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <Card
      as="form"
      noValidate
      aria-labelledby={titleId}
      onSubmit={handleSubmit}
      className="space-y-4 p-4 sm:p-5"
    >
      <h2 id={titleId} className="text-base font-semibold text-fg">
        Create a post
      </h2>

      <Textarea
        ref={textareaRef}
        label="Your post"
        placeholder="What are you watching?"
        rows={4}
        maxLength={MAX_LENGTH}
        showCount
        value={content}
        readOnly={submitting}
        onChange={(event) => {
          setContent(event.target.value);
          setNotice("");
        }}
      />

      <AnimePicker value={anime} onChange={setAnime} disabled={submitting} />

      {error && (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
      <p role="status" className={notice ? "text-sm text-success" : "sr-only"}>
        {notice}
      </p>

      <div className="flex justify-end">
        <Button type="submit" loading={submitting} disabled={!canSubmit}>
          Post
        </Button>
      </div>
    </Card>
  );
}

export default PostComposer;
