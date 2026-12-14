import { useEffect, useId, useRef, useState } from "react";

import Modal from "../../common/Modal";
import Button from "../../common/Button";
import Select from "../../common/Select";
import Textarea from "../../common/Textarea";
import NumberStepper from "../../common/NumberStepper";
import { X } from "../../common/icons";
import cx from "../../../utils/cx";
import FavoriteButton from "../../../features/favorites/FavoriteButton";
import ConfirmDialog from "../../common/ConfirmDialog";

const WHOLE = /^\d+$/;

function validate(form, total) {
  const errors = {};

  if (!WHOLE.test(form.eps)) {
    errors.eps = "Episodes must be a whole number";
  } else if (total > 0 && Number(form.eps) > total) {
    errors.eps = `Episodes (${Number(form.eps)}) cannot exceed total episodes (${total})`;
  }

  if (form.score !== "") {
    const n = Number(form.score);
    const valid =
      Number.isFinite(n) &&
      n >= 1 &&
      n <= 10 &&
      Math.abs(n * 10 - Math.round(n * 10)) < 1e-9;
    if (!valid) {
      errors.score = "Score must be between 1 and 10 with at most 1 decimal";
    }
  }

  if (!WHOLE.test(form.rewatches) || Number(form.rewatches) > 999) {
    errors.rewatches = "Rewatches must be a whole number from 0 to 999";
  }

  return errors;
}

function buildForm(anime) {
  return {
    status: anime.anim_status ?? "watching",
    score: anime.anim_score == null ? "" : String(Number(anime.anim_score)),
    eps: String(anime.anim_current_episode ?? 0),
    tier: anime.anim_tier ?? "",
    rewatches: String(anime.anim_rewatches ?? 0),
    notes: anime.anim_personal_notes ?? "",
  };
}

// "8", "8.0" and "8,0" are the same value; "" is null; other text stays text.
function toComparableNumber(value) {
  const text = String(value ?? "")
    .trim()
    .replace(",", ".");
  if (text === "") return null;
  const n = Number(text);
  return Number.isNaN(n) ? text : n;
}

// Same rules as the payload sent on Save (blank notes = no notes).
function toComparable(form) {
  return {
    status: form.status,
    score: toComparableNumber(form.score),
    eps: toComparableNumber(form.eps),
    tier: form.tier || "",
    rewatches: toComparableNumber(form.rewatches),
    notes: form.notes.trim() ? form.notes : "",
  };
}

function EditAnimeModal({ anime, onClose, onSave, onDelete }) {
  const uid = useId();
  const formId = `${uid}-form`;
  const total = Number(anime.anim_total_episode) || 0;
  const hasImage = Boolean(anime.anim_img_url);
  const [form, setForm] = useState(() => buildForm(anime));
  // Snapshot taken once when the modal opens; "dirty" compares against it.
  const [initial] = useState(() => toComparable(buildForm(anime)));
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState("");

  const busyRef = useRef(false);
  const deleteRef = useRef(null);
  const cancelRemoveRef = useRef(null);

  useEffect(() => {
    if (confirmingDelete) cancelRemoveRef.current?.focus();
  }, [confirmingDelete]);

  const errors = submitted ? validate(form, total) : {};

  const setField = (name, value) =>
    setForm((prev) => ({ ...prev, [name]: value }));

  const current = toComparable(form);
  const dirty = Object.keys(initial).some(
    (key) => initial[key] !== current[key],
  );

  // X, Escape, backdrop and Cancel all end up here (Modal calls onClose).
  const requestClose = () => {
    if (saving || removing) return;
    if (dirty) {
      setConfirmingDiscard(true);
      return;
    }
    onClose();
  };

  const handleStatusChange = (event) => {
    const status = event.target.value;
    setForm((prev) => ({
      ...prev,
      status,
      eps: status === "completed" && total > 0 ? String(total) : prev.eps,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busyRef.current) return;

    setSubmitted(true);
    const found = validate(form, total);
    const firstInvalid = ["score", "eps", "rewatches"].find((k) => found[k]);
    if (firstInvalid) {
      document.getElementById(`${uid}-${firstInvalid}`)?.focus();
      return;
    }

    busyRef.current = true;
    setSaving(true);
    setError("");

    try {
      await onSave(anime.anim_id, {
        eps: Number(form.eps),
        status: form.status,
        tier: form.tier || null,
        score: form.score === "" ? null : Number(form.score),
        notes: form.notes.trim() ? form.notes : null,
        rewatches: Number(form.rewatches),
      });
    } catch (err) {
      setError(err.message || "Failed to update anime");
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setRemoving(true);
    setRemoveError("");

    try {
      await onDelete(anime.anim_id);
    } catch (err) {
      setRemoveError(err.message || "Failed to delete anime");
    } finally {
      busyRef.current = false;
      setRemoving(false);
    }
  };

  const cancelRemove = () => {
    setConfirmingDelete(false);
    setRemoveError("");
    requestAnimationFrame(() => deleteRef.current?.focus());
  };

  const renderHeader = ({ titleId, onClose: close }) => (
    <div
      className={cx(
        "relative z-10 shrink-0 border-b border-border",
        hasImage ? "text-white" : "bg-subtle text-fg",
      )}
    >
      {hasImage && (
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
          <img
            src={anime.anim_img_url}
            alt=""
            className="size-full scale-125 object-cover blur-xl"
          />
          <div className="absolute inset-0 bg-black/65" />
        </div>
      )}

      <div className="relative flex items-end gap-3 px-4 py-4">
        <div className="-mb-8 w-20 shrink-0 sm:w-24">
          {hasImage ? (
            <img
              src={anime.anim_img_url}
              alt=""
              className="aspect-2/3 w-full rounded-md border border-border object-cover shadow-md"
            />
          ) : (
            <div className="aspect-2/3 w-full rounded-md border border-border bg-canvas" />
          )}
        </div>

        <h2
          id={titleId}
          className="line-clamp-2 min-w-0 flex-1 text-base font-semibold sm:text-lg"
        >
          {anime.anim_title}
        </h2>

        <div className="flex shrink-0 items-center gap-1 self-start">
          <FavoriteButton
            externalId={anime.external_id}
            name={anime.anim_title}
            appearance="icon"
            onImage={hasImage}
          />

          <div className="hidden lg:block">
            <Button
              type="submit"
              form={formId}
              loading={saving}
              disabled={removing}
              className={hasImage ? "focus-ring-on-image" : undefined}
            >
              {saving ? "Saving..." : "Save"}
            </Button>
          </div>

          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className={cx(
              "inline-flex size-11 items-center justify-center rounded-md lg:size-8",
              hasImage
                ? "text-white hover:bg-white/15 focus-ring-on-image"
                : "text-muted hover:bg-border/40 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent",
            )}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <Modal
        open
        onClose={requestClose}
        title={anime.anim_title}
        size="xl"
        sheetOnMobile
        header={renderHeader}
        footerClassName="lg:hidden"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={requestClose}
              disabled={saving || removing}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form={formId}
              className="flex-1"
              loading={saving}
              disabled={removing}
            >
              {saving ? "Saving..." : "Save"}
            </Button>
          </>
        }
      >
        <form
          id={formId}
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4 pt-4"
        >
          {error && (
            <div
              role="alert"
              className="rounded-md border border-danger bg-subtle p-3 text-sm text-danger"
            >
              {error}
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-3">
            <Select
              id={`${uid}-status`}
              label="Status"
              name="status"
              value={form.status}
              onChange={handleStatusChange}
              data-autofocus
            >
              <option value="watching">Watching</option>
              <option value="completed">Completed</option>
              <option value="plan to watch">Plan to Watch</option>
              <option value="dropped">Dropped</option>
            </Select>

            <NumberStepper
              id={`${uid}-score`}
              label="Score"
              value={form.score}
              onChange={(v) => setField("score", v)}
              min={1}
              max={10}
              step={0.5}
              allowEmpty
              placeholder="Not rated"
              decreaseLabel="Decrease score"
              increaseLabel="Increase score"
              error={errors.score}
            />

            <NumberStepper
              id={`${uid}-eps`}
              label="Episode progress"
              value={form.eps}
              onChange={(v) => setField("eps", v)}
              min={0}
              max={total > 0 ? total : undefined}
              step={1}
              suffix={total > 0 ? `/ ${total}` : undefined}
              hint={total > 0 ? undefined : "Total unknown"}
              decreaseLabel="Decrease episode"
              increaseLabel="Increase episode"
              error={errors.eps}
            />

            <Select
              id={`${uid}-tier`}
              label="Tier"
              name="tier"
              value={form.tier}
              onChange={(e) => setField("tier", e.target.value)}
            >
              <option value="">None</option>
              {["S", "A", "B", "C", "D"].map((tier) => (
                <option key={tier} value={tier}>
                  {tier}
                </option>
              ))}
            </Select>

            <NumberStepper
              id={`${uid}-rewatches`}
              label="Total rewatches"
              value={form.rewatches}
              onChange={(v) => setField("rewatches", v)}
              min={0}
              max={999}
              step={1}
              decreaseLabel="Decrease rewatches"
              increaseLabel="Increase rewatches"
              error={errors.rewatches}
            />

            <Textarea
              id={`${uid}-notes`}
              label="Notes"
              className="lg:col-span-3"
              rows={4}
              maxLength={2000}
              showCount
              value={form.notes}
              onChange={(e) => setField("notes", e.target.value)}
              placeholder="Write a note about this anime..."
            />
          </div>
        </form>

        {/* DELETE (inline confirmation, no stacked modal) */}
        <div className="mt-6 flex justify-end border-t border-border pt-4">
          {confirmingDelete ? (
            <div
              role="group"
              aria-labelledby={`${uid}-remove-q`}
              className="flex w-full flex-col gap-3 rounded-md border border-danger/40 p-3 sm:w-auto"
            >
              <p id={`${uid}-remove-q`} className="font-medium text-fg">
                Remove this anime from your list?
              </p>
              {removeError && (
                <p role="alert" className="text-xs font-medium text-danger">
                  {removeError}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <Button
                  ref={cancelRemoveRef}
                  variant="secondary"
                  onClick={cancelRemove}
                  disabled={removing}
                >
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  onClick={handleRemove}
                  loading={removing}
                >
                  {removing ? "Removing..." : "Remove"}
                </Button>
              </div>
            </div>
          ) : (
            <Button
              ref={deleteRef}
              variant="danger"
              onClick={() => setConfirmingDelete(true)}
              disabled={saving}
            >
              Delete
            </Button>
          )}
        </div>
      </Modal>
      <ConfirmDialog
        open={confirmingDiscard}
        title="Discard changes?"
        message="Your changes to this entry have not been saved."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        danger
        onConfirm={() => onClose()}
        onCancel={() => setConfirmingDiscard(false)}
      />
    </>
  );
}

export default EditAnimeModal;
