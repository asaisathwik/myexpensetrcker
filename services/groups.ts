import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import type {
  GroupMemberRecord,
  GroupMemberRole,
  GroupRecord,
} from "@/types/firestore";
import { getFirestoreDb } from "./firebase";

function memberDocId(groupId: string, userId: string) {
  return `${groupId}_${userId}`;
}

function mapGroup(id: string, data: Record<string, unknown>): GroupRecord {
  return {
    id,
    owner_id: String(data.owner_id ?? ""),
    name: String(data.name ?? ""),
    created_at: (data.created_at as GroupRecord["created_at"]) ?? null,
  };
}

function mapMember(
  id: string,
  data: Record<string, unknown>
): GroupMemberRecord {
  return {
    id,
    group_id: String(data.group_id ?? ""),
    user_id: String(data.user_id ?? ""),
    role: (data.role === "owner" ? "owner" : "member") as GroupMemberRole,
    added_by: String(data.added_by ?? ""),
    created_at: (data.created_at as GroupMemberRecord["created_at"]) ?? null,
  };
}

export async function createGroup(ownerId: string, name: string) {
  const db = getFirestoreDb();
  const groupRef = await addDoc(collection(db, "groups"), {
    owner_id: ownerId,
    name: name.trim(),
    created_at: serverTimestamp(),
  });
  await setDoc(doc(db, "group_members", memberDocId(groupRef.id, ownerId)), {
    group_id: groupRef.id,
    user_id: ownerId,
    role: "owner",
    added_by: ownerId,
    created_at: serverTimestamp(),
  });
  return groupRef.id;
}

export async function listGroupsForUser(userId: string): Promise<GroupRecord[]> {
  const db = getFirestoreDb();
  const membershipSnap = await getDocs(
    query(collection(db, "group_members"), where("user_id", "==", userId))
  );
  const ids = membershipSnap.docs
    .map((d) => String((d.data() as Record<string, unknown>).group_id ?? ""))
    .filter(Boolean);
  if (ids.length === 0) return [];

  const uniqueIds = [...new Set(ids)];
  const docs = await Promise.all(
    uniqueIds.map((id) => getDoc(doc(db, "groups", id)))
  );
  const groups = docs
    .filter((d) => d.exists())
    .map((d) => mapGroup(d.id, d.data() as Record<string, unknown>));
  return groups.sort((a, b) => {
    const ta = a.created_at?.toMillis?.() ?? 0;
    const tb = b.created_at?.toMillis?.() ?? 0;
    return tb - ta;
  });
}

export async function getGroupForUser(groupId: string, userId: string) {
  const db = getFirestoreDb();
  const membership = await getDoc(
    doc(db, "group_members", memberDocId(groupId, userId))
  );
  if (!membership.exists()) return null;
  const groupSnap = await getDoc(doc(db, "groups", groupId));
  if (!groupSnap.exists()) return null;
  return mapGroup(groupSnap.id, groupSnap.data() as Record<string, unknown>);
}

export async function listMembersForGroup(groupId: string) {
  const db = getFirestoreDb();
  const snap = await getDocs(
    query(collection(db, "group_members"), where("group_id", "==", groupId))
  );
  const members = snap.docs.map((d) =>
    mapMember(d.id, d.data() as Record<string, unknown>)
  );
  const users = await Promise.all(
    members.map((m) => getDoc(doc(db, "users", m.user_id)))
  );
  return members.map((m, idx) => {
    const u = users[idx];
    const data = u.exists() ? (u.data() as Record<string, unknown>) : {};
    const pendingAlias = m.user_id.startsWith("mobile:")
      ? m.user_id.slice("mobile:".length)
      : "";
    return {
      ...m,
      name: String(data.name ?? ""),
      email: String(data.email ?? (pendingAlias ? `${pendingAlias}@pending.local` : "")),
      pending: m.user_id.startsWith("mobile:"),
    };
  });
}

export async function addMemberToGroupByUid(input: {
  groupId: string;
  ownerId: string;
  userId: string;
}) {
  const db = getFirestoreDb();
  const groupSnap = await getDoc(doc(db, "groups", input.groupId));
  if (!groupSnap.exists()) throw new Error("Group not found.");
  const ownerId = String(
    (groupSnap.data() as Record<string, unknown>).owner_id ?? ""
  );
  if (ownerId !== input.ownerId) throw new Error("Only owner can add members.");

  const docRef = doc(db, "group_members", memberDocId(input.groupId, input.userId));
  const existing = await getDoc(docRef);
  if (existing.exists()) return;
  await setDoc(docRef, {
    group_id: input.groupId,
    user_id: input.userId,
    role: "member",
    added_by: input.ownerId,
    created_at: serverTimestamp(),
  });
}

export async function addMemberToGroupByMobile(input: {
  groupId: string;
  ownerId: string;
  mobile: string;
}) {
  const db = getFirestoreDb();
  const groupSnap = await getDoc(doc(db, "groups", input.groupId));
  if (!groupSnap.exists()) throw new Error("Group not found.");
  const ownerId = String(
    (groupSnap.data() as Record<string, unknown>).owner_id ?? ""
  );
  if (ownerId !== input.ownerId) throw new Error("Only owner can add members.");
  const normalized = input.mobile.trim().toLowerCase().replace(/\s+/g, "-");
  if (!normalized) throw new Error("Please enter a value.");

  const pendingUserId = `mobile:${normalized}`;
  const docRef = doc(db, "group_members", memberDocId(input.groupId, pendingUserId));
  const existing = await getDoc(docRef);
  if (existing.exists()) return;
  await setDoc(docRef, {
    group_id: input.groupId,
    user_id: pendingUserId,
    role: "member",
    added_by: input.ownerId,
    created_at: serverTimestamp(),
  });
}

export async function joinGroupFromInvite(groupId: string, userId: string) {
  const db = getFirestoreDb();
  const groupSnap = await getDoc(doc(db, "groups", groupId));
  if (!groupSnap.exists()) return;
  const ownerId = String(
    (groupSnap.data() as Record<string, unknown>).owner_id ?? ""
  );
  const docRef = doc(db, "group_members", memberDocId(groupId, userId));
  const existing = await getDoc(docRef);
  if (existing.exists()) return;
  await setDoc(docRef, {
    group_id: groupId,
    user_id: userId,
    role: userId === ownerId ? "owner" : "member",
    added_by: ownerId || userId,
    created_at: serverTimestamp(),
  });
}
