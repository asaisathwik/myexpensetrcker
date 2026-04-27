"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { getUserProfile, updateUserProfile } from "@/services/users";

export function ProfileModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !user) return;
    setLoading(true);
    setErr(null);
    setMsg(null);
    void (async () => {
      try {
        const profile = await getUserProfile(user.uid);
        setName(profile?.name || "");
        setEmail(profile?.email || user.email || "");
        setMobile(profile?.mobile || "");
      } finally {
        setLoading(false);
      }
    })();
  }, [open, user]);

  const initials = useMemo(() => {
    const seed = name || email || "U";
    return seed.trim().slice(0, 1).toUpperCase();
  }, [name, email]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-4 sm:items-center">
      <button
        type="button"
        aria-label="Close profile"
        className="absolute inset-0 bg-slate-900/40"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md rounded-xl border border-line bg-surface p-6 shadow-2xl">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-line-strong bg-fill text-sm font-extrabold text-heading">
            {initials}
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-heading">Profile</h2>
            <p className="text-xs text-muted">
              Edit details (email and mobile are locked)
            </p>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-muted">Loading profile…</p>
        ) : (
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!user) return;
              if (!name.trim()) {
                setErr("Name is required.");
                return;
              }
              setSaving(true);
              setErr(null);
              setMsg(null);
              try {
                await updateUserProfile({ uid: user.uid, name });
                setMsg("Profile updated.");
              } catch {
                setErr("Could not update profile.");
              } finally {
                setSaving(false);
              }
            }}
          >
            <div>
              <label className="block text-sm font-semibold text-heading">Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-2 w-full rounded-xl border border-line bg-fill px-4 py-3 text-sm text-foreground outline-none focus:border-line-strong"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-heading">Email</label>
              <input
                value={email}
                readOnly
                className="mt-2 w-full cursor-not-allowed rounded-xl border border-line bg-surface-raised px-4 py-3 text-sm text-muted"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-heading">Mobile</label>
              <input
                value={mobile}
                readOnly
                className="mt-2 w-full cursor-not-allowed rounded-xl border border-line bg-surface-raised px-4 py-3 text-sm text-muted"
              />
            </div>
            {msg ? <p className="text-sm text-emerald-700">{msg}</p> : null}
            {err ? <p className="text-sm text-red-600">{err}</p> : null}
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-line px-4 py-2 text-sm font-bold text-heading"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl border border-heading bg-heading px-4 py-2 text-sm font-bold text-surface disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
