"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ProfileModal } from "@/components/ProfileModal";
import { useAuth } from "@/hooks/useAuth";

export function AppShell({
  title,
  children,
  showBackToDashboard,
}: {
  title: string;
  children: React.ReactNode;
  showBackToDashboard?: boolean;
}) {
  const { signOut, user } = useAuth();
  const router = useRouter();
  const [profileOpen, setProfileOpen] = useState(false);
  const initial = useMemo(
    () => (user?.email?.slice(0, 1).toUpperCase() || "U"),
    [user?.email]
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-line bg-background/90 shadow-sm shadow-slate-900/5 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {showBackToDashboard ? (
              <Link
                href="/dashboard"
                className="shrink-0 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-medium text-heading shadow-sm transition-colors hover:border-line-strong hover:bg-surface-raised"
              >
                ← Dashboard
              </Link>
            ) : null}
            <h1 className="truncate text-lg font-extrabold tracking-tight text-heading sm:text-xl">
              {title}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line-strong bg-fill text-sm font-extrabold text-heading transition-colors hover:bg-surface-raised"
              aria-label="Open profile"
              title="Profile"
            >
              {initial}
            </button>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                router.replace("/login");
              }}
              className="shrink-0 rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-heading shadow-sm transition-all hover:border-line-strong hover:bg-surface-raised"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>
      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
    </div>
  );
}
