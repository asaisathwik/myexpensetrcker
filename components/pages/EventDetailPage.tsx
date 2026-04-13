"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/hooks/useAuth";
import { ConfirmDeleteDialog } from "@/components/ConfirmDeleteDialog";
import { IconEdit, IconTrash } from "@/components/entry-icons";
import { EntryEditModal } from "@/components/EntryEditModal";
import {
  addEntry,
  deleteEntry,
  listEntriesForEvent,
  summarizeEntries,
  updateEntry,
} from "@/services/entries";
import { getEventForUser } from "@/services/events";
import { formatInr, groupEntriesByDay } from "@/lib/format";
import type { EntryRecord, EntryType, EventRecord } from "@/types/firestore";

export function EventDetailPage({ eventId }: { eventId: string }) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const formRef = useRef<HTMLDivElement>(null);

  const [event, setEvent] = useState<EventRecord | null>(null);
  const [entries, setEntries] = useState<EntryRecord[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [amount, setAmount] = useState("");
  const [type, setType] = useState<EntryType>("expense");
  const [purpose, setPurpose] = useState("");
  const [date, setDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [adding, setAdding] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [editingEntry, setEditingEntry] = useState<EntryRecord | null>(null);
  const [entryToDelete, setEntryToDelete] = useState<EntryRecord | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setPageLoading(true);
    setNotFound(false);
    try {
      const ev = await getEventForUser(eventId, user.uid);
      if (!ev) {
        setNotFound(true);
        setEvent(null);
        setEntries([]);
        return;
      }
      setEvent(ev);
      const list = await listEntriesForEvent(eventId, user.uid);
      setEntries(list);
    } finally {
      setPageLoading(false);
    }
  }, [eventId, user]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    void load();
  }, [user, authLoading, router, load]);

  const totals = useMemo(() => summarizeEntries(entries), [entries]);

  const entryDayGroups = useMemo(() => groupEntriesByDay(entries), [entries]);

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-muted">
        Loading…
      </div>
    );
  }

  if (pageLoading) {
    return (
      <AppShell title="Event" showBackToDashboard>
        <p className="text-sm text-muted">Loading…</p>
      </AppShell>
    );
  }

  if (notFound || !event) {
    return (
      <AppShell title="Event" showBackToDashboard>
        <div className="rounded-xl border border-line bg-surface p-8 text-center shadow-md shadow-slate-900/8">
          <p className="text-lg font-extrabold text-heading">Event not found</p>
          <p className="mt-2 text-sm text-muted">
            It may have been removed or you don&apos;t have access.
          </p>
          <Link
            href="/dashboard"
            className="mt-6 inline-block rounded-xl border border-line-strong bg-fill px-4 py-2 text-sm font-bold text-heading shadow-sm hover:bg-surface-raised"
          >
            Back to dashboard
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <>
      <AppShell title={event.name} showBackToDashboard>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-line bg-surface p-5 shadow-md shadow-slate-900/8">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">
              Total income
            </p>
            <p className="mt-2 text-2xl font-extrabold tabular-nums text-heading">
              {formatInr(totals.totalIncome)}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface p-5 shadow-md shadow-slate-900/8">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">
              Total expense
            </p>
            <p className="mt-2 text-2xl font-extrabold tabular-nums text-red-700">
              {formatInr(totals.totalExpense)}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface p-5 shadow-md shadow-slate-900/8">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">
              Balance
            </p>
            <p
              className={`mt-2 text-2xl font-extrabold tabular-nums ${
                totals.balance >= 0 ? "text-heading" : "text-red-700"
              }`}
            >
              {formatInr(totals.balance)}
            </p>
          </div>
        </div>

        <div ref={formRef} className="mt-10 scroll-mt-24">
          <h2 className="text-base font-extrabold uppercase tracking-wider text-heading">
            Add entry
          </h2>
          <form
            className="mt-4 rounded-xl border border-line bg-surface p-5 shadow-md shadow-slate-900/8 sm:p-6"
            onSubmit={async (e) => {
              e.preventDefault();
              setFormError(null);
              const num = Number.parseFloat(amount);
              if (!Number.isFinite(num) || num <= 0) {
                setFormError("Enter a valid positive amount.");
                return;
              }
              if (!user) return;
              setAdding(true);
              try {
                await addEntry({
                  eventId,
                  userId: user.uid,
                  amount: num,
                  type,
                  note: purpose,
                  date,
                });
                setAmount("");
                setPurpose("");
                try {
                  const list = await listEntriesForEvent(eventId, user.uid);
                  setEntries(list);
                } catch {
                  setFormError(
                    "Entry was saved, but the list could not be refreshed. Reload the page."
                  );
                  return;
                }
              } catch {
                setFormError("Could not add entry. Try again.");
              } finally {
                setAdding(false);
              }
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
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
                  placeholder="0.00"
                  className="mt-2 min-h-[44px] w-full rounded-xl border border-line bg-fill px-4 py-3 text-base text-foreground outline-none transition-colors focus:border-line-strong focus:ring-2 focus:ring-heading/15"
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
                  className="mt-2 min-h-[44px] w-full rounded-xl border border-line bg-fill px-4 py-3 text-base text-foreground outline-none transition-colors focus:border-line-strong focus:ring-2 focus:ring-heading/15 [color-scheme:light]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-heading">
                  Purpose{" "}
                  <span className="font-normal text-muted">(optional)</span>
                </label>
                <input
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="What was this for?"
                  className="mt-2 min-h-[44px] w-full rounded-xl border border-line bg-fill px-4 py-3 text-base text-foreground placeholder:text-muted-soft outline-none transition-colors focus:border-line-strong focus:ring-2 focus:ring-heading/15"
                />
              </div>
            </div>
            {formError ? (
              <p className="mt-4 text-sm text-red-600" role="alert">
                {formError}
              </p>
            ) : null}
            <div className="mt-6">
              <button
                type="submit"
                disabled={adding}
                className="min-h-[48px] w-full rounded-xl border border-heading bg-heading py-3 text-sm font-bold text-surface shadow-md transition-all hover:opacity-95 disabled:opacity-60 sm:w-auto sm:px-8"
              >
                {adding ? "Adding…" : "Add entry"}
              </button>
            </div>
          </form>
        </div>

        <section className="mt-12">
          <h2 className="text-base font-extrabold uppercase tracking-wider text-heading">
            Entries
          </h2>
          <div className="mt-4 overflow-hidden rounded-xl border border-line bg-surface shadow-md shadow-slate-900/8">
            {entries.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <p className="text-base font-bold text-heading">No entries yet</p>
                <p className="mt-2 text-sm text-muted">
                  Add your first income or expense above.
                </p>
              </div>
            ) : (
              <>
                <div className="md:hidden">
                  {entryDayGroups.map((group) => (
                    <section
                      key={group.dayKey}
                      className="border-b border-line last:border-b-0"
                    >
                      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line bg-surface-raised px-4 py-3">
                        <div className="min-w-0">
                          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-muted">
                            Entry date
                          </p>
                          <p className="mt-1 text-lg font-extrabold tabular-nums tracking-tight text-heading">
                            {group.label}
                          </p>
                        </div>
                        <p className="shrink-0 text-xs font-medium text-muted">
                          {group.items.length}{" "}
                          {group.items.length === 1 ? "entry" : "entries"}
                        </p>
                      </div>
                      <ul className="divide-y divide-line">
                        {group.items.map((row) => (
                          <li key={row.id} className="p-4">
                            <div className="flex items-start gap-3">
                              <div className="min-w-0 flex-1">
                                <span
                                  className={`inline-flex rounded-lg px-2 py-0.5 text-xs font-bold capitalize ${
                                    row.type === "income"
                                      ? "bg-sky-100 text-heading"
                                      : "bg-red-100 text-red-900"
                                  }`}
                                >
                                  {row.type}
                                </span>
                                <p className="mt-2 break-words text-sm leading-snug">
                                  <span className="text-muted">Purpose: </span>
                                  {row.note ? (
                                    <span className="text-foreground">{row.note}</span>
                                  ) : (
                                    <span className="italic text-muted-soft">
                                      —
                                    </span>
                                  )}
                                </p>
                              </div>
                              <div className="flex shrink-0 flex-nowrap items-center justify-end gap-1.5 sm:gap-2">
                                <span
                                  className={`whitespace-nowrap text-right text-sm font-extrabold tabular-nums leading-none sm:text-lg ${
                                    row.type === "income"
                                      ? "text-heading"
                                      : "text-red-700"
                                  }`}
                                >
                                  {row.type === "expense" ? "−" : "+"}
                                  {formatInr(row.amount)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setEditingEntry(row)}
                                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-fill text-heading shadow-sm transition-colors hover:border-line-strong hover:bg-surface-raised active:scale-[0.98]"
                                  aria-label="Edit entry"
                                >
                                  <IconEdit className="h-[18px] w-[18px]" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEntryToDelete(row)}
                                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700 shadow-sm transition-colors hover:bg-red-100 active:scale-[0.98]"
                                  aria-label="Delete entry"
                                >
                                  <IconTrash className="h-[18px] w-[18px]" />
                                </button>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>

                <div className="hidden max-h-[min(32rem,60vh)] overflow-auto md:block">
                  <table className="w-full min-w-[480px] border-collapse text-left text-sm">
                    <thead className="sticky top-0 z-10 border-b border-line bg-surface-raised">
                      <tr>
                        <th className="px-3 py-3 pl-4 text-xs font-extrabold uppercase tracking-wide text-heading sm:px-4">
                          Type
                        </th>
                        <th className="min-w-[10rem] px-3 py-3 text-xs font-extrabold uppercase tracking-wide text-heading sm:px-4">
                          Purpose
                        </th>
                        <th className="px-3 py-3 text-right text-xs font-extrabold uppercase tracking-wide text-heading sm:px-4">
                          Amount
                        </th>
                        <th className="w-[168px] px-3 py-3 pr-4 text-right text-xs font-extrabold uppercase tracking-wide text-heading sm:px-4">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    {entryDayGroups.map((group) => (
                      <tbody key={group.dayKey}>
                        <tr className="bg-fill">
                          <td
                            colSpan={4}
                            className="border-y border-line px-4 py-2.5"
                          >
                            <span className="text-[11px] font-extrabold uppercase tracking-[0.15em] text-muted">
                              Entry date{" "}
                            </span>
                            <span className="text-sm font-extrabold tabular-nums text-heading">
                              {group.label}
                            </span>
                            <span className="ml-2 text-xs font-medium text-muted">
                              · {group.items.length}{" "}
                              {group.items.length === 1 ? "entry" : "entries"}
                            </span>
                          </td>
                        </tr>
                        {group.items.map((row) => (
                          <tr
                            key={row.id}
                            className="border-b border-line transition-colors hover:bg-surface-raised"
                          >
                            <td className="px-3 py-3 pl-4 sm:px-4">
                              <span
                                className={`inline-flex rounded-lg px-2 py-0.5 text-xs font-bold capitalize ${
                                  row.type === "income"
                                    ? "bg-sky-100 text-heading"
                                    : "bg-red-100 text-red-900"
                                }`}
                              >
                                {row.type}
                              </span>
                            </td>
                            <td className="max-w-[14rem] px-3 py-3 text-muted sm:max-w-md sm:px-4">
                              <span className="line-clamp-2 break-words text-foreground">
                                {row.note || (
                                  <span className="text-muted-soft">—</span>
                                )}
                              </span>
                            </td>
                            <td
                              className={`px-3 py-3 text-right font-extrabold tabular-nums sm:px-4 ${
                                row.type === "income"
                                  ? "text-heading"
                                  : "text-red-700"
                              }`}
                            >
                              {row.type === "expense" ? "−" : "+"}
                              {formatInr(row.amount)}
                            </td>
                            <td className="px-3 py-2.5 pr-4 sm:px-4">
                              <div className="ml-auto grid w-full max-w-[11.5rem] grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingEntry(row)}
                                  className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-line bg-fill text-xs font-bold text-heading transition-colors hover:border-line-strong hover:bg-surface-raised"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEntryToDelete(row)}
                                  className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-red-200 bg-red-50 text-xs font-bold text-red-800 transition-colors hover:bg-red-100"
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    ))}
                  </table>
                </div>
              </>
            )}
          </div>
        </section>

        <section className="mt-12 rounded-xl border border-line bg-surface p-6 shadow-md shadow-slate-900/8 sm:p-8">
          <h2 className="text-center text-sm font-extrabold uppercase tracking-[0.2em] text-heading">
            Final statement
          </h2>
          <div className="mx-auto mt-8 max-w-md space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <span className="text-sm font-medium text-muted">Total income</span>
              <span className="text-lg font-extrabold tabular-nums text-heading">
                {formatInr(totals.totalIncome)}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-line pb-3">
              <span className="text-sm font-medium text-muted">Total expense</span>
              <span className="text-lg font-extrabold tabular-nums text-red-700">
                {formatInr(totals.totalExpense)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-sm font-bold text-heading">Balance</span>
              <span
                className={`text-xl font-extrabold tabular-nums ${
                  totals.balance >= 0 ? "text-heading" : "text-red-700"
                }`}
              >
                {formatInr(totals.balance)}
              </span>
            </div>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-line bg-fill p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">
                Income lines
              </p>
              <p className="mt-2 text-2xl font-extrabold text-heading">
                {entries.filter((e) => e.type === "income").length}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-fill p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">
                Expense lines
              </p>
              <p className="mt-2 text-2xl font-extrabold text-red-700">
                {entries.filter((e) => e.type === "expense").length}
              </p>
            </div>
          </div>
        </section>
      </AppShell>

      <EntryEditModal
        open={editingEntry !== null}
        entry={editingEntry}
        onClose={() => setEditingEntry(null)}
        onSave={async (data) => {
          if (!editingEntry || !user) return;
          await updateEntry(editingEntry.id, data);
          const list = await listEntriesForEvent(eventId, user.uid);
          setEntries(list);
        }}
      />

      <ConfirmDeleteDialog
        open={entryToDelete !== null}
        title="Delete this entry?"
        description="This removes the row from this event. This action cannot be undone."
        onCancel={() => {
          if (!deleteBusy) setEntryToDelete(null);
        }}
        confirming={deleteBusy}
        onConfirm={async () => {
          if (!entryToDelete || !user) return;
          setDeleteBusy(true);
          try {
            await deleteEntry(entryToDelete.id);
            const list = await listEntriesForEvent(eventId, user.uid);
            setEntries(list);
            setEntryToDelete(null);
          } finally {
            setDeleteBusy(false);
          }
        }}
      />

      <button
        type="button"
        onClick={scrollToForm}
        className={`fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full border border-heading bg-heading text-2xl font-light text-surface shadow-xl shadow-slate-900/25 transition-transform hover:scale-105 hover:opacity-95 active:scale-95 sm:hidden ${
          editingEntry || entryToDelete ? "pointer-events-none opacity-0" : ""
        }`}
        aria-label="Add entry"
      >
        +
      </button>
    </>
  );
}
