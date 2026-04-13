"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CreateEventModal } from "@/components/CreateEventModal";
import { useAuth } from "@/hooks/useAuth";
import { createEvent, listEventsForUser } from "@/services/events";
import { formatEventDate } from "@/lib/format";
import type { EventRecord } from "@/types/firestore";

export function DashboardPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) return;
    setEventsLoading(true);
    try {
      const list = await listEventsForUser(user.uid);
      setEvents(list);
    } finally {
      setEventsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    void refresh();
  }, [user, loading, router, refresh]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-muted">
        Loading…
      </div>
    );
  }

  return (
    <>
      <AppShell title="MyMoney">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-muted">Signed in as</p>
            <p className="mt-1 truncate text-base font-bold text-heading">
              {user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center justify-center rounded-xl border border-heading bg-heading px-5 py-3 text-sm font-bold text-surface shadow-md transition-all hover:opacity-95"
          >
            + Create event
          </button>
        </div>

        <section className="mt-10">
          <h2 className="text-base font-extrabold uppercase tracking-wider text-heading">
            Your events
          </h2>

          {eventsLoading ? (
            <p className="mt-6 text-sm text-muted">Loading events…</p>
          ) : events.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed border-line bg-surface-raised px-6 py-16 text-center shadow-inner shadow-slate-900/5">
              <p className="text-lg font-bold text-heading">No events yet</p>
              <p className="mt-2 text-sm text-muted">
                Create your first event to start logging income and expenses.
              </p>
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="mt-6 rounded-xl border border-line-strong bg-surface px-4 py-2 text-sm font-bold text-heading shadow-sm transition-colors hover:bg-surface-raised"
              >
                Create event
              </button>
            </div>
          ) : (
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {events.map((ev) => (
                <li
                  key={ev.id}
                  className="group flex flex-col rounded-xl border border-line bg-surface p-5 shadow-md shadow-slate-900/8 transition-all hover:border-line-strong"
                >
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-base font-bold text-heading">
                      {ev.name}
                    </h3>
                    <p className="mt-1 text-sm text-muted">
                      Created {formatEventDate(ev.created_at)}
                    </p>
                  </div>
                  <div className="mt-5">
                    <Link
                      href={`/events/${ev.id}`}
                      className="inline-flex w-full items-center justify-center rounded-xl border border-line bg-fill py-2.5 text-sm font-bold text-heading transition-colors group-hover:border-line-strong group-hover:bg-surface-raised"
                    >
                      Open
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </AppShell>

      <CreateEventModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreate={async (name) => {
          if (!user) return;
          await createEvent(user.uid, name);
          await refresh();
        }}
      />
    </>
  );
}
