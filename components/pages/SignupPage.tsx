"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { getFirebaseAuth } from "@/services/firebase";
import { joinGroupFromInvite } from "@/services/groups";
import { ensureUserDocument } from "@/services/users";
import { useAuth } from "@/hooks/useAuth";

export function SignupPage({ joinGroupId }: { joinGroupId?: string }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (user) router.replace("/dashboard");
  }, [user, loading, router]);

  if (loading || user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-muted">
        Loading…
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12 sm:px-6">
        <div className="mb-10 text-center">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-muted">
            Personal finance
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-heading sm:text-4xl">
            Join MyMoney
          </h1>
          <p className="mt-2 text-sm text-muted">
            One account. Your events and entries stay private.
          </p>
        </div>

        <div className="rounded-xl border border-line bg-surface p-6 shadow-xl shadow-slate-900/10 sm:p-8">
          <form
            className="space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              setError(null);
              if (!name.trim()) {
                setError("Please enter your name.");
                return;
              }
              if (password.length < 6) {
                setError("Use at least 6 characters for the password.");
                return;
              }
              if (password !== confirmPassword) {
                setError("Password and confirm password do not match.");
                return;
              }
              const normalized = mobile.replace(/\D/g, "");
              if (normalized.length < 10) {
                setError("Enter a valid mobile number.");
                return;
              }
              setSubmitting(true);
              try {
                const auth = getFirebaseAuth();
                const cred = await createUserWithEmailAndPassword(
                  auth,
                  email.trim(),
                  password
                );
                await ensureUserDocument(
                  cred.user.uid,
                  cred.user.email ?? email.trim(),
                  normalized,
                  name.trim()
                );
                if (joinGroupId) {
                  await joinGroupFromInvite(joinGroupId, cred.user.uid);
                }
                router.replace("/dashboard");
              } catch {
                setError("Could not create account. Email may already be in use.");
              } finally {
                setSubmitting(false);
              }
            }}
          >
            <div>
              <label
                htmlFor="signup-name"
                className="block text-sm font-semibold text-heading"
              >
                Name
              </label>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-2 w-full rounded-xl border border-line bg-fill px-4 py-3 text-foreground outline-none transition-colors focus:border-line-strong focus:ring-2 focus:ring-heading/15"
              />
            </div>
            <div>
              <label
                htmlFor="signup-email"
                className="block text-sm font-semibold text-heading"
              >
                Email
              </label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-2 w-full rounded-xl border border-line bg-fill px-4 py-3 text-foreground outline-none transition-colors focus:border-line-strong focus:ring-2 focus:ring-heading/15"
              />
            </div>
            <div>
              <label
                htmlFor="signup-mobile"
                className="block text-sm font-semibold text-heading"
              >
                Mobile number
              </label>
              <input
                id="signup-mobile"
                type="tel"
                autoComplete="tel"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="9876543210"
                className="mt-2 w-full rounded-xl border border-line bg-fill px-4 py-3 text-foreground outline-none transition-colors focus:border-line-strong focus:ring-2 focus:ring-heading/15"
              />
            </div>
            <div>
              <label
                htmlFor="signup-password"
                className="block text-sm font-semibold text-heading"
              >
                Password
              </label>
              <input
                id="signup-password"
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-2 w-full rounded-xl border border-line bg-fill px-4 py-3 text-foreground outline-none transition-colors focus:border-line-strong focus:ring-2 focus:ring-heading/15"
              />
            </div>
            <div>
              <label
                htmlFor="signup-confirm-password"
                className="block text-sm font-semibold text-heading"
              >
                Confirm password
              </label>
              <input
                id="signup-confirm-password"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-2 w-full rounded-xl border border-line bg-fill px-4 py-3 text-foreground outline-none transition-colors focus:border-line-strong focus:ring-2 focus:ring-heading/15"
              />
            </div>
            {error ? (
              <p className="text-sm text-red-600" role="alert">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={submitting || loading}
              className="w-full rounded-xl border border-heading bg-heading py-3 text-sm font-bold text-surface shadow-md transition-all hover:opacity-95 disabled:opacity-60"
            >
              {submitting ? "Creating…" : "Create account"}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-muted">
            Already have an account?{" "}
            <Link
              href={joinGroupId ? `/login?joinGroup=${joinGroupId}` : "/login"}
              className="font-bold text-heading underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
