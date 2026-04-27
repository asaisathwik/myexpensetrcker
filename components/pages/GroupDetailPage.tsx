"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/hooks/useAuth";
import {
  addGroupEntry,
  listEntriesForGroup,
  summarizeGroupEntries,
} from "@/services/groupEntries";
import {
  addMemberToGroupByMobile,
  addMemberToGroupByUid,
  getGroupForUser,
  listMembersForGroup,
} from "@/services/groups";
import { searchUsersByMobile } from "@/services/users";
import { formatEntryDayShort, formatEventDate, formatInr } from "@/lib/format";
import type { EntryType, GroupEntryRecord } from "@/types/firestore";

type GroupMemberView = {
  id: string;
  user_id: string;
  role: "owner" | "member";
  name: string;
  email: string;
  pending?: boolean;
};

export function GroupDetailPage({ groupId }: { groupId: string }) {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [groupName, setGroupName] = useState("");
  const [ownerId, setOwnerId] = useState("");
  const [createdAt, setCreatedAt] = useState<string>("—");
  const [members, setMembers] = useState<GroupMemberView[]>([]);
  const [entries, setEntries] = useState<GroupEntryRecord[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [searchMobile, setSearchMobile] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<
    Array<{ uid: string; email: string }>
  >([]);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [amount, setAmount] = useState("");
  const [type, setType] = useState<EntryType>("expense");
  const [purpose, setPurpose] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [addingEntry, setAddingEntry] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setPageLoading(true);
    setNotFound(false);
    try {
      const group = await getGroupForUser(groupId, user.uid);
      if (!group) {
        setNotFound(true);
        return;
      }
      setGroupName(group.name);
      setOwnerId(group.owner_id);
      setCreatedAt(formatEventDate(group.created_at));
      const list = await listMembersForGroup(groupId);
      const entryRows = await listEntriesForGroup(groupId);
      setMembers(
        list.map((m) => ({
          id: m.id,
          user_id: m.user_id,
          role: m.role,
          name: m.name,
          email: m.email,
          pending: m.pending,
        }))
      );
      setEntries(entryRows);
    } finally {
      setPageLoading(false);
    }
  }, [groupId, user]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    void load();
  }, [loading, user, router, load]);

  const inviteUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/signup?joinGroup=${encodeURIComponent(groupId)}`;
  }, [groupId]);

  const isOwner = !!user && ownerId === user.uid;
  const totals = useMemo(() => summarizeGroupEntries(entries), [entries]);
  const groupedEntries = useMemo(() => {
    const map = new Map<string, GroupEntryRecord[]>();
    for (const e of entries) {
      const key = e.date || "_nodate";
      const list = map.get(key) ?? [];
      list.push(e);
      map.set(key, list);
    }
    const keys = [...map.keys()].sort((a, b) => b.localeCompare(a));
    return keys.map((k) => ({
      key: k,
      label: k === "_nodate" ? "No date" : formatEntryDayShort(k),
      rows: map.get(k) ?? [],
    }));
  }, [entries]);
  const memberMap = useMemo(() => {
    const m = new Map<string, GroupMemberView>();
    for (const row of members) m.set(row.user_id, row);
    return m;
  }, [members]);
  const memberStats = useMemo(() => {
    const map = new Map<string, { income: number; expense: number }>();
    for (const e of entries) {
      const stat = map.get(e.user_id) ?? { income: 0, expense: 0 };
      if (e.type === "income") stat.income += e.amount;
      else stat.expense += e.amount;
      map.set(e.user_id, stat);
    }
    return [...map.entries()].map(([uid, s]) => {
      const member = memberMap.get(uid);
      return {
        uid,
        name: member?.name || "Member",
        email: member?.email || "",
        income: s.income,
        expense: s.expense,
        balance: s.income - s.expense,
      };
    });
  }, [entries, memberMap]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-muted">
        Loading…
      </div>
    );
  }

  if (pageLoading) {
    return (
      <AppShell title="Group" showBackToDashboard>
        <p className="text-sm text-muted">Loading group…</p>
      </AppShell>
    );
  }

  if (notFound) {
    return (
      <AppShell title="Group" showBackToDashboard>
        <div className="rounded-xl border border-line bg-surface p-8 text-center shadow-md shadow-slate-900/8">
          <p className="text-lg font-bold text-heading">Group not found</p>
          <p className="mt-2 text-sm text-muted">
            You may not be a member of this group.
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title={groupName || "Group"} showBackToDashboard>
      <section className="rounded-xl border border-line bg-surface p-6 shadow-md shadow-slate-900/8">
        <p className="text-xs font-bold uppercase tracking-wider text-muted">
          Group overview
        </p>
        <p className="mt-1 text-sm text-muted">Created {createdAt}</p>
        <p className="mt-3 text-sm text-muted">
          Share this link so others can register and join this group:
        </p>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <input
            readOnly
            value={inviteUrl}
            className="w-full rounded-xl border border-line bg-fill px-4 py-2.5 text-sm text-foreground"
          />
          <button
            type="button"
            onClick={async () => {
              if (!inviteUrl) return;
              await navigator.clipboard.writeText(inviteUrl);
              setActionMsg("Invite link copied.");
              setActionErr(null);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1200);
            }}
            className="inline-flex min-w-[98px] items-center justify-center rounded-xl border border-heading bg-heading px-3 py-2.5 text-sm font-bold text-surface"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </section>

      {isOwner ? (
        <section className="mt-8 rounded-xl border border-line bg-surface p-6 shadow-md shadow-slate-900/8">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold uppercase tracking-wider text-heading">
              Members
            </h2>
            <button
              type="button"
              onClick={() => setAddMemberOpen(true)}
              className="rounded-xl border border-heading bg-heading px-3 py-2 text-xs font-bold text-surface"
            >
              Add member
            </button>
          </div>
        </section>
      ) : (
        <section className="mt-8 rounded-xl border border-line bg-surface p-6 shadow-md shadow-slate-900/8">
          <p className="text-sm text-muted">
            Only the group owner can add members by mobile.
          </p>
        </section>
      )}

      <section className="mt-8 rounded-xl border border-line bg-surface p-6 shadow-md shadow-slate-900/8">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-extrabold uppercase tracking-wider text-heading">
            Members
          </h2>
          <button
            type="button"
            onClick={() => setMembersOpen((v) => !v)}
            className="rounded-xl border border-line-strong bg-surface-raised px-3 py-2 text-xs font-bold text-heading"
          >
            {membersOpen ? "Hide members" : "Show members"}
          </button>
        </div>
        {membersOpen ? (
          members.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No members found.</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {members.map((m) => (
                <li
                  key={m.id}
                  className="flex flex-col gap-1 rounded-xl border border-line bg-fill px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-heading">
                      {m.name || "Member"}
                    </p>
                    <p className="truncate text-xs text-muted">{m.email || "No email"}</p>
                  </div>
                  <span className="inline-flex w-fit rounded-lg border border-line-strong px-2 py-0.5 text-xs font-bold capitalize text-heading">
                    {m.role}
                  </span>
                </li>
              ))}
            </ul>
          )
        ) : (
          <p className="mt-3 text-sm text-muted">Member list is hidden.</p>
        )}
      </section>

      <section className="mt-8 rounded-xl border border-line bg-surface p-6 shadow-md shadow-slate-900/8">
        <h2 className="text-base font-extrabold uppercase tracking-wider text-heading">
          Group entries
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-line bg-fill p-4">
            <p className="text-xs uppercase text-muted">Total income</p>
            <p className="mt-1 text-xl font-extrabold text-heading">
              {formatInr(totals.totalIncome)}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-fill p-4">
            <p className="text-xs uppercase text-muted">Total expense</p>
            <p className="mt-1 text-xl font-extrabold text-red-700">
              {formatInr(totals.totalExpense)}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-fill p-4">
            <p className="text-xs uppercase text-muted">Balance</p>
            <p className="mt-1 text-xl font-extrabold text-heading">
              {formatInr(totals.balance)}
            </p>
          </div>
        </div>

        <form
          className="mt-6 grid gap-3 sm:grid-cols-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const num = Number.parseFloat(amount);
            if (!Number.isFinite(num) || num <= 0) {
              setActionErr("Enter valid amount.");
              return;
            }
            setAddingEntry(true);
            setActionErr(null);
            try {
              await addGroupEntry({
                groupId,
                userId: user.uid,
                amount: num,
                type,
                note: purpose,
                date,
              });
              setAmount("");
              setPurpose("");
              const rows = await listEntriesForGroup(groupId);
              setEntries(rows);
              setActionMsg("Entry added.");
            } catch {
              setActionErr("Could not add group entry.");
            } finally {
              setAddingEntry(false);
            }
          }}
        >
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount"
            className="rounded-xl border border-line bg-fill px-4 py-3 text-sm"
          />
          <div className="flex rounded-xl border border-line bg-fill p-1">
            {(["income", "expense"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`flex-1 rounded-lg py-2 text-sm font-bold capitalize ${
                  type === t
                    ? "bg-heading text-surface"
                    : "text-zinc-500 hover:text-zinc-900"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-xl border border-line bg-fill px-4 py-3 text-sm [color-scheme:light]"
          />
          <input
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="Purpose"
            className="rounded-xl border border-line bg-fill px-4 py-3 text-sm"
          />
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={addingEntry}
              className="rounded-xl border border-heading bg-heading px-4 py-2.5 text-sm font-bold text-surface"
            >
              {addingEntry ? "Adding…" : "Add entry"}
            </button>
          </div>
        </form>

        <div className="mt-6 space-y-4">
          {groupedEntries.length === 0 ? (
            <p className="text-sm text-muted">No entries yet.</p>
          ) : (
            groupedEntries.map((g) => (
              <div key={g.key} className="overflow-hidden rounded-xl border border-line">
                <div className="bg-surface-raised px-4 py-2 text-sm font-bold text-heading">
                  {g.label}
                </div>
                <div className="overflow-auto">
                  <table className="w-full min-w-[620px] text-left text-sm">
                    <thead className="border-b border-line bg-fill">
                      <tr>
                        <th className="px-3 py-2">Type</th>
                        <th className="px-3 py-2">Purpose</th>
                        <th className="px-3 py-2">Added by</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {g.rows.map((r) => {
                        const m = memberMap.get(r.user_id);
                        const name = m?.name || "Member";
                        return (
                          <tr key={r.id} className="border-b border-line">
                            <td className="px-3 py-2 capitalize">{r.type}</td>
                            <td className="px-3 py-2">{r.note || "—"}</td>
                            <td className="px-3 py-2">{name}</td>
                            <td
                              className={`px-3 py-2 text-right font-bold ${
                                r.type === "income" ? "text-heading" : "text-red-700"
                              }`}
                            >
                              {r.type === "expense" ? "−" : "+"}
                              {formatInr(r.amount)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="mt-8 rounded-xl border border-line bg-surface p-6 shadow-md shadow-slate-900/8">
        <h2 className="text-base font-extrabold uppercase tracking-wider text-heading">
          Member summary
        </h2>
        {memberStats.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No member totals yet.</p>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {memberStats.map((s) => (
              <li key={s.uid} className="rounded-xl border border-line bg-fill p-4">
                <p className="truncate text-sm font-bold text-heading">{s.name}</p>
                <p className="truncate text-xs text-muted">{s.email || "No email"}</p>
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <p className="text-muted">Income</p>
                    <p className="font-bold text-heading">{formatInr(s.income)}</p>
                  </div>
                  <div>
                    <p className="text-muted">Expense</p>
                    <p className="font-bold text-red-700">{formatInr(s.expense)}</p>
                  </div>
                  <div>
                    <p className="text-muted">Balance</p>
                    <p className="font-bold text-heading">{formatInr(s.balance)}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8 rounded-xl border border-line bg-surface p-6 shadow-md shadow-slate-900/8">
        <h2 className="text-base font-extrabold uppercase tracking-wider text-heading">
          Final summary
        </h2>
        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between border-b border-line pb-2">
            <span className="text-sm text-muted">Total income</span>
            <span className="text-lg font-extrabold text-heading">
              {formatInr(totals.totalIncome)}
            </span>
          </div>
          <div className="flex items-center justify-between border-b border-line pb-2">
            <span className="text-sm text-muted">Total expense</span>
            <span className="text-lg font-extrabold text-red-700">
              {formatInr(totals.totalExpense)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-heading">Balance</span>
            <span className="text-xl font-extrabold text-heading">
              {formatInr(totals.balance)}
            </span>
          </div>
        </div>
      </section>

      {actionMsg ? <p className="mt-4 text-sm text-emerald-700">{actionMsg}</p> : null}
      {actionErr ? <p className="mt-2 text-sm text-red-600">{actionErr}</p> : null}
      <p className="mt-8 text-xs text-muted">
        Next step (later): shared group entries and group-level calculations.
      </p>
      <Link
        href="/dashboard"
        className="mt-4 inline-flex rounded-xl border border-line-strong bg-surface-raised px-4 py-2 text-sm font-bold text-heading"
      >
        Back to dashboard
      </Link>

      {addMemberOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
          <button
            type="button"
            aria-label="Close"
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setAddMemberOpen(false)}
          />
          <div className="relative w-full max-w-lg rounded-xl border border-line bg-surface p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-heading">Add member</h3>
            <p className="mt-1 text-sm text-muted">
              Owner can search registered users or add any label as member.
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <input
                value={searchMobile}
                onChange={(e) => setSearchMobile(e.target.value)}
                placeholder="Enter mobile number"
                className="w-full rounded-xl border border-line bg-fill px-4 py-3 text-sm text-foreground outline-none focus:border-line-strong"
              />
              <button
                type="button"
                disabled={searching}
                onClick={async () => {
                  setSearching(true);
                  setActionErr(null);
                  setActionMsg(null);
                  try {
                    const rows = await searchUsersByMobile(searchMobile);
                    setSearchResults(rows);
                    if (rows.length === 0) setActionErr("No registered user found.");
                  } finally {
                    setSearching(false);
                  }
                }}
                className="rounded-xl border border-line-strong bg-surface-raised px-4 py-3 text-sm font-bold text-heading"
              >
                {searching ? "Searching…" : "Search"}
              </button>
              <button
                type="button"
                onClick={async () => {
                  setActionErr(null);
                  setActionMsg(null);
                  try {
                    await addMemberToGroupByMobile({
                      groupId,
                      ownerId: user.uid,
                      mobile: searchMobile,
                    });
                    await load();
                    setActionMsg("Member added.");
                  } catch (err) {
                    const msg = err instanceof Error ? err.message : "Could not add member.";
                    setActionErr(msg);
                  }
                }}
                className="rounded-xl border border-line-strong bg-surface-raised px-4 py-3 text-sm font-bold text-heading"
              >
                Add member
              </button>
            </div>
            {searchResults.length > 0 ? (
              <ul className="mt-4 space-y-2">
                {searchResults.map((u) => (
                  <li
                    key={u.uid}
                    className="flex items-center justify-between rounded-xl border border-line bg-fill p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-heading">{u.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await addMemberToGroupByUid({
                            groupId,
                            ownerId: user.uid,
                            userId: u.uid,
                          });
                          await load();
                          setActionMsg("Member added.");
                          setActionErr(null);
                          setAddMemberOpen(false);
                        } catch (err) {
                          const msg = err instanceof Error ? err.message : "Could not add member.";
                          setActionErr(msg);
                        }
                      }}
                      className="rounded-xl border border-heading bg-heading px-3 py-2 text-xs font-bold text-surface"
                    >
                      Add
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="mt-5 text-right">
              <button
                type="button"
                onClick={() => setAddMemberOpen(false)}
                className="rounded-xl border border-line px-4 py-2 text-sm font-bold text-heading"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
