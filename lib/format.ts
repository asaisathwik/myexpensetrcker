import type { EntryRecord } from "@/types/firestore";

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export function formatInr(amount: number) {
  return inr.format(amount);
}

export function formatEventDate(isoOrTimestamp: { toDate?: () => Date } | null) {
  if (!isoOrTimestamp?.toDate) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
    }).format(isoOrTimestamp.toDate());
  } catch {
    return "—";
  }
}

export function formatTableDate(yyyyMmDd: string) {
  if (!yyyyMmDd) return "—";
  const [y, m, d] = yyyyMmDd.split("-").map(Number);
  if (!y || !m || !d) return yyyyMmDd;
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(dt);
}

/** Short calendar day for group headers, e.g. `12/4/26`. */
export function formatEntryDayShort(yyyyMmDd: string) {
  if (!yyyyMmDd) return "—";
  const [y, m, d] = yyyyMmDd.split("-").map(Number);
  if (!y || !m || !d) return yyyyMmDd;
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "numeric",
    year: "2-digit",
  }).format(dt);
}

/** Newest days first; preserves order within a day from `entries`. */
export function groupEntriesByDay(entries: EntryRecord[]) {
  const buckets = new Map<string, EntryRecord[]>();
  const missingDate: EntryRecord[] = [];
  for (const e of entries) {
    const key = e.date?.trim() || "";
    if (!key) {
      missingDate.push(e);
      continue;
    }
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(e);
  }
  const keys = [...buckets.keys()].sort((a, b) => b.localeCompare(a));
  const out = keys.map((dayKey) => ({
    dayKey,
    label: formatEntryDayShort(dayKey),
    items: buckets.get(dayKey)!,
  }));
  if (missingDate.length > 0) {
    out.push({
      dayKey: "_nodate",
      label: "No date",
      items: missingDate,
    });
  }
  return out;
}
