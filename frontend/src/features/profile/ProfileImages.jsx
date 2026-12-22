import { useEffect, useId, useRef, useState } from "react";

import Avatar from "../../components/common/Avatar";
import Button from "../../components/common/Button";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import ProfileBanner from "./ProfileBanner";
import { toAccentKey } from "./profileAccents";
import { removeProfileImage, uploadProfileImage } from "./profileApi";
import { toImageActionMessage } from "./profileErrors";
import { useAuth } from "../../context/useAuth";

const MB = 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const RULES = {
  avatar: {
    label: "Avatar",
    field: "avatarUrl",
    maxBytes: 2 * MB,
    maxLabel: "2 MB",
    hint: "Square images work best.",
  },
  banner: {
    label: "Banner",
    field: "bannerUrl",
    maxBytes: 4 * MB,
    maxLabel: "4 MB",
    hint: "Wide images work best. They are cropped to fit.",
  },
};

// Client check only for fast feedback. The server still validates the content.
function checkFile(file, rules) {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return "Choose a JPG, PNG, or WebP image.";
  }

  if (file.size === 0) {
    return "This file is empty. Choose another image.";
  }

  if (file.size > rules.maxBytes) {
    const size = (file.size / MB).toFixed(1);
    return `${rules.label} must be at most ${rules.maxLabel}. This file is ${size} MB.`;
  }

  return "";
}

function ImageField({ kind, displayName, currentUrl, onSaved }) {
  const rules = RULES[kind];
  const labelId = useId();
  const inputRef = useRef(null);
  const chooseRef = useRef(null);
  const draftRef = useRef(null);
  const inFlight = useRef(false);

  const [draft, setDraft] = useState(null); // { file, url } (local preview)
  const [busy, setBusy] = useState(null); // null | "upload" | "remove"
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [removeError, setRemoveError] = useState("");

  // Free the preview URL when the field unmounts.
  useEffect(
    () => () => {
      if (draftRef.current) URL.revokeObjectURL(draftRef.current.url);
    },
    [],
  );

  const replaceDraft = (next) => {
    if (draftRef.current) URL.revokeObjectURL(draftRef.current.url);
    draftRef.current = next;
    setDraft(next);
  };

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    // Reset so choosing the same file again still fires onChange.
    event.target.value = "";

    if (!file) return;

    setNotice("");

    const problem = checkFile(file, rules);
    if (problem) {
      setError(problem); // keep the previous draft, if any
      return;
    }

    setError("");
    replaceDraft({ file, url: URL.createObjectURL(file) });
  };

  const handleCancel = () => {
    replaceDraft(null);
    setError("");
  };

  const handleUpload = async () => {
    if (!draft || inFlight.current) return;

    inFlight.current = true;
    setBusy("upload");
    setError("");
    setNotice("");

    try {
      const updated = await uploadProfileImage(kind, draft.file);
      onSaved(rules.field, updated[rules.field]);
      replaceDraft(null);
      setNotice(`${rules.label} updated.`);
    } catch (err) {
      // The draft stays so the person can retry without choosing again.
      setError(toImageActionMessage(err) ?? "");
    } finally {
      inFlight.current = false;
      setBusy(null);
    }
  };

  const handleRemove = async () => {
    if (inFlight.current) return;

    inFlight.current = true;
    setBusy("remove");
    setRemoveError("");

    try {
      const updated = await removeProfileImage(kind);
      onSaved(rules.field, updated[rules.field]);
      setConfirmOpen(false);
      setError("");
      setNotice(`${rules.label} removed.`);
      // The Remove button disappears, so move focus somewhere sensible.
      requestAnimationFrame(() => chooseRef.current?.focus());
    } catch (err) {
      setRemoveError(toImageActionMessage(err) ?? "");
    } finally {
      inFlight.current = false;
      setBusy(null);
    }
  };

  const previewUrl = draft?.url ?? currentUrl;
  const disabled = busy !== null;

  return (
    <div role="group" aria-labelledby={labelId} className="space-y-3">
      <p id={labelId} className="text-sm font-medium">
        {rules.label}
      </p>

      {kind === "avatar" ? (
        <Avatar src={previewUrl} name={displayName} size="lg" decorative />
      ) : (
        <div className="h-24 sm:h-32">
          <ProfileBanner src={previewUrl} />
        </div>
      )}

      {draft && (
        <p className="truncate text-sm text-muted">
          Preview, not saved yet: {draft.file.name}
        </p>
      )}

      <p className="text-sm text-muted">
        {rules.hint} JPG, PNG, or WebP, up to {rules.maxLabel}.
      </p>

      <input
        ref={inputRef}
        type="file"
        hidden
        accept={ALLOWED_TYPES.join(",")}
        onChange={handleFile}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          ref={chooseRef}
          variant="secondary"
          size="sm"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          {draft ? "Choose another file" : "Choose file"}
        </Button>

        {draft && (
          <>
            <Button
              size="sm"
              loading={busy === "upload"}
              disabled={disabled}
              onClick={handleUpload}
            >
              Upload
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={handleCancel}
            >
              Cancel
            </Button>
          </>
        )}

        {currentUrl && (
          <Button
            variant="danger"
            size="sm"
            disabled={disabled}
            onClick={() => {
              setRemoveError("");
              setConfirmOpen(true);
            }}
          >
            Remove
          </Button>
        )}
      </div>

      <div role="status" className="min-h-5 text-sm">
        {busy ? (
          <span className="text-muted">
            {busy === "upload" ? "Uploading…" : "Removing…"}
          </span>
        ) : (
          <span className="text-success">{notice}</span>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title={`Remove ${rules.label.toLowerCase()}?`}
        message={
          kind === "avatar"
            ? "Your avatar will be removed and your initials will be shown instead."
            : "Your banner will be removed and the default gradient will be shown instead."
        }
        confirmLabel="Remove"
        danger
        loading={busy === "remove"}
        error={removeError}
        onConfirm={handleRemove}
        onCancel={() => {
          setConfirmOpen(false);
          setRemoveError("");
        }}
      />
    </div>
  );
}

function ProfileImages({ profile }) {
  const titleId = useId();
  const [urls, setUrls] = useState({
    avatarUrl: profile.avatarUrl ?? null,
    bannerUrl: profile.bannerUrl ?? null,
  });

  // Update only the field that changed, so two parallel uploads never
  // overwrite each other with a stale value.
  const { updateUser } = useAuth();

  const handleSaved = (field, url) => {
    setUrls((prev) => ({ ...prev, [field]: url ?? null }));
    if (field === "avatarUrl") updateUser({ avatarUrl: url ?? null });
  };

  return (
    <section
      data-accent={toAccentKey(profile.accent)}
      aria-labelledby={titleId}
      className="space-y-6"
    >
      <h2 id={titleId} className="text-sm font-medium">
        Profile images
      </h2>

      <ImageField
        kind="avatar"
        displayName={profile.displayName}
        currentUrl={urls.avatarUrl}
        onSaved={handleSaved}
      />
      <ImageField
        kind="banner"
        displayName={profile.displayName}
        currentUrl={urls.bannerUrl}
        onSaved={handleSaved}
      />
    </section>
  );
}

export default ProfileImages;
