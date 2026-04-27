import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import type { UserProfile } from "@/types/firestore";
import { getFirestoreDb } from "./firebase";

function normalizeMobile(input: string) {
  return input.replace(/\D/g, "");
}

export async function ensureUserDocument(
  uid: string,
  email: string,
  mobile?: string,
  name?: string
) {
  const db = getFirestoreDb();
  await setDoc(
    doc(db, "users", uid),
    {
      uid,
      email,
      ...(mobile ? { mobile: normalizeMobile(mobile) } : {}),
      ...(name ? { name: name.trim() } : {}),
    },
    { merge: true }
  );
}

export async function getUserProfile(uid: string) {
  const db = getFirestoreDb();
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return null;
  const data = snap.data() as Record<string, unknown>;
  return {
    uid: String(data.uid ?? uid),
    email: String(data.email ?? ""),
    mobile: String(data.mobile ?? ""),
    name: String(data.name ?? ""),
  } satisfies UserProfile;
}

export async function updateUserProfile(input: {
  uid: string;
  name: string;
}) {
  const db = getFirestoreDb();
  await setDoc(
    doc(db, "users", input.uid),
    {
      name: input.name.trim(),
      updated_at: new Date().toISOString(),
    },
    { merge: true }
  );
}

export async function searchUsersByMobile(rawMobile: string) {
  const mobile = normalizeMobile(rawMobile);
  if (!mobile) return [] as UserProfile[];
  const db = getFirestoreDb();
  const q = query(
    collection(db, "users"),
    where("mobile", "==", mobile),
    limit(10)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      uid: String(data.uid ?? d.id),
      email: String(data.email ?? ""),
      mobile: String(data.mobile ?? ""),
    } satisfies UserProfile;
  });
}
