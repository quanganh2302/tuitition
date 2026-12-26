"use client";

import { useTranslations } from "next-intl";
import { FormEventHandler, ReactNode, useId, useLayoutEffect, useRef } from "react";
import { createPortal, useFormStatus } from "react-dom";

export const focusRing = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700";
export const secondaryButton = `${focusRing} min-h-11 rounded-xl border border-slate-400 bg-white px-4 font-medium text-slate-800 hover:bg-slate-50`;

type DialogProps = {
  title: string;
  description: string;
  onClose: () => void;
  children: ReactNode;
  submitLabel: string;
  pending?: boolean;
  disabled?: boolean;
  danger?: boolean;
  compact?: boolean;
  error?: string;
  onSubmit?: FormEventHandler<HTMLFormElement>;
  action?: (data: FormData) => void;
  noValidate?: boolean;
};

function Footer({ onClose, submitLabel, pending, disabled, danger }: Pick<
  DialogProps, "onClose" | "submitLabel" | "pending" | "disabled" | "danger"
>) {
  const t = useTranslations("Forms");
  const status = useFormStatus();
  const busy = pending || status.pending;
  return (
    <footer className="flex shrink-0 justify-end gap-3 border-t border-slate-200 bg-white px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-7">
      <button type="button" onClick={onClose} className={`${secondaryButton} flex-1 sm:flex-none sm:min-w-24`}>
        {t("cancel")}
      </button>
      <button
        type="submit"
        disabled={busy || disabled}
        aria-busy={busy}
        className={`${focusRing} flex min-h-11 flex-[2] items-center justify-center gap-2 rounded-xl px-4 font-semibold disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600 sm:flex-none sm:min-w-32 ${danger ? "bg-red-700 text-white hover:bg-red-800" : "bg-lucasYellow text-slate-950 hover:bg-yellow-300"}`}
      >
        {busy && <span aria-hidden className="h-4 w-4 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin" />}
        {busy ? t(danger ? "deleting" : "saving") : submitLabel}
      </button>
    </footer>
  );
}

export default function FormDialog({
  title, description, onClose, children, submitLabel, pending, disabled, danger,
  compact, error, onSubmit, action, noValidate,
}: DialogProps) {
  const t = useTranslations("Forms");
  const id = useId();
  const dialog = useRef<HTMLFormElement>(null);
  const close = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const trigger = document.activeElement;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    close.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previous;
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
    };
  }, []);

  useLayoutEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.isComposing) {
        event.preventDefault();
        onClose();
      }
      if (event.key !== "Tab" || !dialog.current) return;
      const last = dialog.current.querySelector<HTMLButtonElement>("footer button:last-child:enabled")
        ?? dialog.current.querySelector<HTMLButtonElement>("footer button");
      if (event.shiftKey && document.activeElement === close.current) {
        event.preventDefault();
        last?.focus();
      } else if ((!event.shiftKey && document.activeElement === last) ||
        !dialog.current.contains(document.activeElement)) {
        event.preventDefault();
        close.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  // Portal out of tables and scrolling containers. Cloudinary opens its own iframe above this layer.
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/50 px-1.5 sm:items-center sm:p-5">
      <form
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        aria-describedby={`${id}-description`}
        action={action}
        noValidate={noValidate}
        onSubmit={pending || disabled ? (event) => event.preventDefault() : onSubmit}
        className={`flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white text-left text-sm font-normal leading-5 text-slate-900 shadow-2xl [overflow-wrap:anywhere] sm:rounded-3xl ${compact ? "max-w-md" : "max-w-2xl"}`}
      >
        <header className={`flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-7 sm:py-5 ${danger ? "bg-red-50" : "bg-lucasSkyLight"}`}>
          <div className="min-w-0">
            <h2 id={id} className="text-xl font-semibold leading-7 tracking-tight">{title}</h2>
            <p id={`${id}-description`} className="mt-1 text-slate-600">{description}</p>
          </div>
          <button
            type="button" ref={close} onClick={onClose} aria-label={t("close")}
            className={`${focusRing} flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-700 hover:bg-white`}
          >
            <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </header>
        <div className="flex min-h-0 flex-col gap-6 overflow-y-auto overscroll-contain px-4 py-5 sm:px-7 sm:py-6 [&>*]:shrink-0">
          {children}
        </div>
        {error && <p role="alert" className="shrink-0 bg-red-50 px-4 py-3 text-red-800 sm:px-7">{error}</p>}
        <Footer {...{ onClose, submitLabel, pending, disabled, danger }} />
      </form>
    </div>,
    document.body
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-slate-200 pt-5 first-of-type:border-0 first-of-type:pt-0">
      <h3 className="mb-3 text-base font-semibold">{title}</h3>
      <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}
