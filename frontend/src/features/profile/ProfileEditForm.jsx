import { useRef, useState } from "react";
import { Link } from "react-router-dom";

import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import Textarea from "../../components/common/Textarea";
import cx from "../../utils/cx";
import ProfileAccentPicker from "./ProfileAccentPicker";
import { toAccentKey } from "./profileAccents";
import { updateProfile } from "./profileApi";
import { toActionMessage } from "./profileErrors";
import ProfileImages from "./ProfileImages";

const DISPLAY_NAME_MAX = 20;
const BIO_MAX = 500;

// A username longer than the limit is only a fallback display name.
// Sending it back would be rejected, so the field starts empty instead.
const toInitialName = (profile) =>
  profile.displayName.length > DISPLAY_NAME_MAX &&
  profile.displayName === profile.username
    ? ""
    : profile.displayName;

// savedName = last value known to be stored. A longer name is accepted only if unchanged.
function validate({ displayName, bio, savedName }) {
  const errors = {};
  const name = displayName.trim();

  if (name.length > DISPLAY_NAME_MAX && name !== savedName) {
    errors.displayName = `Display name must be at most ${DISPLAY_NAME_MAX} characters.`;
  }

  if (displayName.trim().length > DISPLAY_NAME_MAX) {
    errors.displayName = `Display name must be at most ${DISPLAY_NAME_MAX} characters.`;
  }

  if (bio.length > BIO_MAX) {
    errors.bio = `Bio must be at most ${BIO_MAX} characters (currently ${bio.length}).`;
  }

  return errors;
}

function ProfileEditForm({ profile }) {
  const [displayName, setDisplayName] = useState(() => toInitialName(profile));
  const [savedName, setSavedName] = useState(() => toInitialName(profile));
  const [bio, setBio] = useState(profile.bio ?? "");
  const [isPrivate, setIsPrivate] = useState(profile.isPrivate);
  const [accent, setAccent] = useState(toAccentKey(profile.accent));

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);

  const clearFeedback = () => {
    setNotice("");
    setServerError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (inFlight.current) return;

    clearFeedback();

    const found = validate({ displayName, bio, savedName });
    setErrors(found);

    if (Object.keys(found).length > 0) return;

    inFlight.current = true;
    setSaving(true);

    try {
      const updated = await updateProfile({
        displayName: displayName.trim() === "" ? null : displayName.trim(),
        bio: bio.trim() === "" ? null : bio.trim(),
        isPrivate,
        accent,
      });

      const nextName = toInitialName(updated);
      setDisplayName(nextName);
      setSavedName(nextName);
      setBio(updated.bio ?? "");
      setIsPrivate(updated.isPrivate);
      setAccent(toAccentKey(updated.accent));
      setNotice("Profile saved.");
    } catch (error) {
      setServerError(toActionMessage(error) ?? "");
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  };

  const profilePath = `/u/${encodeURIComponent(profile.username)}`;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mx-auto max-w-2xl space-y-6 rounded-md border border-border bg-subtle p-6 text-fg"
    >
      <h1 className="text-2xl font-semibold">Edit profile</h1>

      {serverError && (
        <div
          role="alert"
          className="rounded-md border border-danger/40 bg-canvas p-3 text-sm text-danger"
        >
          {serverError}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-md border border-success/40 bg-canvas p-3 text-sm text-success"
        >
          {notice}{" "}
          <Link to={profilePath} className="font-medium underline">
            View profile
          </Link>
        </div>
      )}

      <fieldset disabled={saving} className="min-w-0 space-y-6">
        <ProfileImages profile={profile} />

        <Input
          id="displayName"
          name="displayName"
          label="Display name"
          maxLength={DISPLAY_NAME_MAX}
          value={displayName}
          onChange={(event) => {
            setDisplayName(event.target.value);
            clearFeedback();
          }}
          error={errors.displayName}
          hint={
            errors.displayName
              ? undefined
              : `Up to ${DISPLAY_NAME_MAX} characters. Leave empty to use your username (@${profile.username}).`
          }
        />

        <Textarea
          id="bio"
          name="bio"
          label="Bio"
          rows={5}
          maxLength={BIO_MAX}
          showCount
          value={bio}
          onChange={(event) => {
            setBio(event.target.value);
            clearFeedback();
          }}
          error={errors.bio}
        />

        <div className="flex items-start justify-between gap-4">
          <div>
            <p id="private-label" className="text-sm font-medium">
              Private profile
            </p>
            <p id="private-desc" className="text-sm text-muted">
              Your anime list and statistics are hidden from other people. They
              can still follow you without approval.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isPrivate}
            aria-labelledby="private-label"
            aria-describedby="private-desc"
            onClick={() => {
              setIsPrivate((prev) => !prev);
              clearFeedback();
            }}
            className={cx(
              "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors motion-reduce:transition-none",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              "disabled:cursor-not-allowed disabled:opacity-60",
              isPrivate ? "bg-accent-emphasis" : "bg-border-strong",
            )}
          >
            <span
              aria-hidden="true"
              className={cx(
                "inline-block size-5 rounded-full bg-on-accent transition-transform motion-reduce:transition-none",
                isPrivate ? "translate-x-5" : "translate-x-0.5",
              )}
            />
          </button>
        </div>

        <ProfileAccentPicker
          value={accent}
          onChange={(next) => {
            setAccent(next);
            clearFeedback();
          }}
        />
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={saving}>
          {saving ? "Saving…" : "Save"}
        </Button>

        <Link
          to={profilePath}
          className="text-sm font-medium text-muted hover:text-fg hover:underline"
        >
          Back to profile
        </Link>
      </div>
    </form>
  );
}

export default ProfileEditForm;
