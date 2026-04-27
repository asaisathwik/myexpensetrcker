"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { getFirebaseAuth } from "@/services/firebase";
import { useAuth } from "@/hooks/useAuth";

export function LoginPage({ joinGroupId }: { joinGroupId?: string }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
            MyMoney
          </h1>
          <p className="mt-2 text-sm text-muted">
            Sign in to track events, entries, and balances.
          </p>
        </div>

        <div className="rounded-xl border border-line bg-surface p-6 shadow-xl shadow-slate-900/10 sm:p-8">
          <form
            className="space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              setError(null);
              setSubmitting(true);
              try {
                const auth = getFirebaseAuth();
                await signInWithEmailAndPassword(auth, email.trim(), password);
                router.replace("/dashboard");
              } catch {
                setError("Invalid email or password.");
              } finally {
                setSubmitting(false);
              }
            }}
          >
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-semibold text-heading"
              >
                Email
              </label>
              <input
                id="login-email"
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
                htmlFor="login-password"
                className="block text-sm font-semibold text-heading"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
              {submitting ? "Signing in…" : "Sign in"}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-muted">
            No account?{" "}
            <Link
              href={joinGroupId ? `/signup?joinGroup=${joinGroupId}` : "/signup"}
              className="font-bold text-heading underline-offset-4 hover:underline"
            >
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
