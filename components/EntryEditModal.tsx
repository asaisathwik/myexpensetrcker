"use client";

import { useEffect, useState } from "react";
import type { EntryRecord, EntryType } from "@/types/firestore";

export function EntryEditModal({
  open,
  entry,
  onClose,
  onSave,
}: {
  open: boolean;
  entry: EntryRecord | null;
  onClose: () => void;
  onSave: (data: {
    amount: number;
    type: EntryType;
    note: string;
    date: string;
  }) => Promise<void>;
}) {
  const [amount, setAmount] = useState("");
  const [type, setType] = useState<EntryType>("expense");
  const [note, setNote] = useState("");
  const [date, setDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !entry) return;
    setAmount(String(entry.amount));
    setType(entry.type);
    setNote(entry.note);
    setDate(entry.date);
    setError(null);
    setSaving(false);
  }, [open, entry]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !entry) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center p-4 sm:items-center">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-entry-title"
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-line bg-surface p-5 shadow-2xl shadow-slate-900/15 sm:p-6"
      >
        <h2
          id="edit-entry-title"
          className="text-xl font-extrabold tracking-tight text-heading"
        >
          Edit entry
        </h2>
        <p className="mt-1 text-sm text-muted">
          Update amount, type, date, or purpose.
        </p>
        <form
          className="mt-5 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const num = Number.parseFloat(amount);
            if (!Number.isFinite(num) || num <= 0) {
              setError("Enter a valid positive amount.");
              return;
            }
            setSaving(true);
            setError(null);
            try {
              await onSave({
                amount: num,
                type,
                note,
                date,
              });
              onClose();
            } catch {
              setError("Could not save changes. Try again.");
            } finally {
              setSaving(false);
            }
          }}
        >
          <div>
            <label className="block text-sm font-semibold text-heading">
              Amount
            </label>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-2 w-full rounded-xl border border-line bg-fill px-4 py-3 text-base text-foreground outline-none focus:border-line-strong focus:ring-2 focus:ring-heading/15"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-heading">
              Type
            </label>
            <div className="mt-2 flex rounded-xl border border-line bg-zinc-200/60 p-1">
              {(["income", "expense"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`min-h-[44px] flex-1 rounded-lg text-sm font-bold capitalize transition-all ${
                    type === t
                      ? "bg-heading text-surface shadow-md ring-1 ring-heading/25"
                      : "bg-transparent text-zinc-500 hover:bg-zinc-300/70 hover:text-zinc-800"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-heading">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-2 w-full min-h-[44px] rounded-xl border border-line bg-fill px-4 py-3 text-base text-foreground outline-none focus:border-line-strong focus:ring-2 focus:ring-heading/15 [color-scheme:light]"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-heading">
              Purpose{" "}
              <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What was this for?"
              className="mt-2 w-full rounded-xl border border-line bg-fill px-4 py-3 text-base text-foreground placeholder:text-muted-soft outline-none focus:border-line-strong focus:ring-2 focus:ring-heading/15"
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
              className="min-h-[44px] rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-heading hover:bg-surface-raised"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-xl border border-heading bg-heading px-5 py-2.5 text-sm font-bold text-surface shadow-md hover:opacity-95 disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
