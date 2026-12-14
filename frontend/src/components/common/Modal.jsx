import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import cx from "../../utils/cx";
import { X } from "./icons";

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

const SIZES = {
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

// Open modals, bottom to top. Only the top one reacts to the keyboard, and
// the page scroll lock is released only when the last one closes.
const openModals = [];
let bodyOverflowBeforeLock = "";

export default function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  footerClassName = "",
  size = "md",
  header,
  sheetOnMobile = false,
}) {
  const titleId = useId();
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return undefined;
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    const entry = {};
    const previouslyFocused = document.activeElement;
    if (openModals.length === 0) {
      bodyOverflowBeforeLock = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    openModals.push(entry);

    const getFocusable = () =>
      Array.from(dialog.querySelectorAll(FOCUSABLE)).filter(
        (el) => el.getClientRects().length > 0,
      );

    // Initial focus: element marked data-autofocus, otherwise the first control.
    const preferred = dialog.querySelector("[data-autofocus]");
    (preferred instanceof HTMLElement
      ? preferred
      : (getFocusable()[0] ?? dialog)
    ).focus();

    function handleKeyDown(event) {
      if (openModals[openModals.length - 1] !== entry) return;
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current?.();
        return;
      }
      if (event.key !== "Tab") return;

      const items = getFocusable();
      if (items.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;

      if (!dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && (active === first || active === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      openModals.splice(openModals.indexOf(entry), 1);
      if (openModals.length === 0) {
        document.body.style.overflow = bodyOverflowBeforeLock;
      }
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [open]);

  if (!open) return null;

  const requestClose = () => onClose?.();

  return createPortal(
    <div
      className={cx(
        "fixed inset-0 z-50 flex justify-center bg-black/50",
        sheetOnMobile
          ? "items-stretch lg:items-center lg:p-4"
          : "items-end sm:items-center sm:p-4",
      )}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cx(
          "flex w-full flex-col overflow-hidden border border-border bg-canvas text-fg shadow-lg outline-none",
          SIZES[size] ?? SIZES.md,
          sheetOnMobile
            ? "h-dvh rounded-none lg:h-auto lg:max-h-[90dvh] lg:rounded-md"
            : "max-h-[90dvh] rounded-t-md sm:rounded-md",
        )}
      >
        {typeof header === "function" ? (
          header({ titleId, onClose: requestClose })
        ) : (
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-2">
            <h2 id={titleId} className="text-base font-semibold">
              {title}
            </h2>
            <button
              type="button"
              aria-label="Close"
              onClick={requestClose}
              className="inline-flex size-11 items-center justify-center rounded-md text-muted hover:bg-border/40 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent lg:size-8"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 text-sm">
          {children}
        </div>
        {footer && (
          <div
            className={cx(
              "flex shrink-0 flex-wrap justify-end gap-2 border-t border-border bg-subtle px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
              footerClassName,
            )}
          >
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
