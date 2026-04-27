import {
  addDoc,
  collection,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import type { GroupEntryRecord, EntryType } from "@/types/firestore";
import { getFirestoreDb } from "./firebase";

function mapGroupEntry(id: string, data: Record<string, unknown>): GroupEntryRecord {
  return {
    id,
    group_id: String(data.group_id ?? ""),
    user_id: String(data.user_id ?? ""),
    amount: Number(data.amount ?? 0),
    type: (data.type === "income" ? "income" : "expense") as EntryType,
    note: String(data.note ?? ""),
    date: String(data.date ?? ""),
    created_at: (data.created_at as GroupEntryRecord["created_at"]) ?? null,
  };
}

export async function addGroupEntry(input: {
  groupId: string;
  userId: string;
  amount: number;
  type: EntryType;
  note: string;
  date: string;
}) {
  const db = getFirestoreDb();
  await addDoc(collection(db, "group_entries"), {
    group_id: input.groupId,
    user_id: input.userId,
    amount: input.amount,
    type: input.type,
    note: input.note.trim(),
    date: input.date,
    created_at: serverTimestamp(),
  });
}

export async function listEntriesForGroup(groupId: string) {
  const db = getFirestoreDb();
  const q = query(collection(db, "group_entries"), where("group_id", "==", groupId));
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => mapGroupEntry(d.id, d.data()));
  return rows.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    const ca = a.created_at?.toMillis?.() ?? 0;
    const cb = b.created_at?.toMillis?.() ?? 0;
    return cb - ca;
  });
}

export function summarizeGroupEntries(entries: GroupEntryRecord[]) {
  let totalIncome = 0;
  let totalExpense = 0;
  for (const e of entries) {
    if (e.type === "income") totalIncome += e.amount;
    else totalExpense += e.amount;
  }
  return {
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
  };
}
