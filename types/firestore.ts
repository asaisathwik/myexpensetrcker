import type { Timestamp } from "firebase/firestore";

export type EntryType = "income" | "expense";

export type UserProfile = {
  uid: string;
  email: string;
};

export type EventRecord = {
  id: string;
  user_id: string;
  name: string;
  created_at: Timestamp | null;
};

export type EntryRecord = {
  id: string;
  event_id: string;
  user_id: string;
  amount: number;
  type: EntryType;
  /** Stored in Firestore as `note`; shown in UI as “Purpose”. */
  note: string;
  date: string;
  created_at: Timestamp | null;
};
