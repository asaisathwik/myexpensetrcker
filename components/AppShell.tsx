"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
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
  const { signOut } = useAuth();
  const router = useRouter();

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
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>
    </div>
  );
}
