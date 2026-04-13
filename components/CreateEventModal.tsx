"use client";

import { useEffect, useState } from "react";

export function CreateEventModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (name: string) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setName("");
      setError(null);
      setSaving(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <button
        type="button"
        aria-label="Close modal"
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-md rounded-xl border border-line bg-surface p-6 shadow-2xl shadow-slate-900/15 transition-transform duration-200 sm:p-8"
      >
        <h2 className="text-xl font-extrabold tracking-tight text-heading">
          Create event
        </h2>
        <p className="mt-1 text-sm text-muted">
          Group expenses under a name (month, trip, project…).
        </p>
        <form
          className="mt-6 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const trimmed = name.trim();
            if (!trimmed) {
              setError("Please enter a name.");
              return;
            }
            setSaving(true);
            setError(null);
            try {
              await onCreate(trimmed);
              onClose();
            } catch {
              setError("Could not create event. Try again.");
            } finally {
              setSaving(false);
            }
          }}
        >
          <div>
            <label
              htmlFor="event-name"
              className="block text-sm font-semibold text-heading"
            >
              Event name
            </label>
            <input
              id="event-name"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="April 2026"
              className="mt-2 w-full rounded-xl border border-line bg-fill px-4 py-3 text-foreground placeholder:text-muted-soft outline-none ring-0 transition-colors focus:border-line-strong focus:ring-2 focus:ring-heading/15"
            />
          </div>
          {error ? (
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
          ) : null}
          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-heading transition-colors hover:bg-surface-raised"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl border border-heading bg-heading px-4 py-2.5 text-sm font-bold text-surface shadow-md transition-all hover:opacity-95 disabled:opacity-60"
            >
              {saving ? "Saving…" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
