import { doc, setDoc } from "firebase/firestore";
import { getFirestoreDb } from "./firebase";

export async function ensureUserDocument(uid: string, email: string) {
  const db = getFirestoreDb();
  await setDoc(doc(db, "users", uid), { uid, email }, { merge: true });
}
