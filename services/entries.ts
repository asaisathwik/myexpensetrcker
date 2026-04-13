import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import type { EntryRecord, EntryType } from "@/types/firestore";
import { getFirestoreDb } from "./firebase";

function mapEntry(id: string, data: Record<string, unknown>): EntryRecord {
  return {
    id,
    event_id: String(data.event_id ?? ""),
    user_id: String(data.user_id ?? ""),
    amount: Number(data.amount ?? 0),
    type: (data.type === "income" ? "income" : "expense") as EntryType,
    note: String(data.note ?? ""),
    date: String(data.date ?? ""),
    created_at: (data.created_at as EntryRecord["created_at"]) ?? null,
  };
}

export async function addEntry(input: {
  eventId: string;
  userId: string;
  amount: number;
  type: EntryType;
  note: string;
  date: string;
}) {
  const db = getFirestoreDb();
  await addDoc(collection(db, "entries"), {
    event_id: input.eventId,
    user_id: input.userId,
    amount: input.amount,
    type: input.type,
    note: input.note.trim(),
    date: input.date,
    created_at: serverTimestamp(),
  });
}

export async function updateEntry(
  entryId: string,
  input: {
    amount: number;
    type: EntryType;
    note: string;
    date: string;
  }
) {
  const db = getFirestoreDb();
  const ref = doc(db, "entries", entryId);
  await updateDoc(ref, {
    amount: input.amount,
    type: input.type,
    note: input.note.trim(),
    date: input.date,
  });
}

export async function deleteEntry(entryId: string) {
  const db = getFirestoreDb();
  await deleteDoc(doc(db, "entries", entryId));
}

export async function listEntriesForEvent(
  eventId: string,
  userId: string
): Promise<EntryRecord[]> {
  const db = getFirestoreDb();
  const q = query(
    collection(db, "entries"),
    where("user_id", "==", userId),
    where("event_id", "==", eventId)
  );
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => mapEntry(d.id, d.data()));
  return rows.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    const ca = a.created_at?.toMillis?.() ?? 0;
    const cb = b.created_at?.toMillis?.() ?? 0;
    return cb - ca;
  });
}

export function summarizeEntries(entries: EntryRecord[]) {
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
