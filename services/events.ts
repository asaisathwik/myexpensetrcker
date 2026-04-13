import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import type { EventRecord } from "@/types/firestore";
import { getFirestoreDb } from "./firebase";

function mapEvent(id: string, data: Record<string, unknown>): EventRecord {
  return {
    id,
    user_id: String(data.user_id ?? ""),
    name: String(data.name ?? ""),
    created_at: (data.created_at as EventRecord["created_at"]) ?? null,
  };
}

export async function createEvent(userId: string, name: string) {
  const db = getFirestoreDb();
  const ref = await addDoc(collection(db, "events"), {
    user_id: userId,
    name: name.trim(),
    created_at: serverTimestamp(),
  });
  return ref.id;
}

export async function listEventsForUser(userId: string): Promise<EventRecord[]> {
  const db = getFirestoreDb();
  const q = query(collection(db, "events"), where("user_id", "==", userId));
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => mapEvent(d.id, d.data()));
  return rows.sort((a, b) => {
    const ta = a.created_at?.toMillis?.() ?? 0;
    const tb = b.created_at?.toMillis?.() ?? 0;
    return tb - ta;
  });
}

export async function getEventForUser(
  eventId: string,
  userId: string
): Promise<EventRecord | null> {
  const db = getFirestoreDb();
  const ref = doc(db, "events", eventId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const data = snap.data() as Record<string, unknown>;
  if (String(data.user_id) !== userId) return null;
  return mapEvent(snap.id, data);
}
