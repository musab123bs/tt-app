"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Bell, LogOut, Menu } from "lucide-react";

import { AdminNavigation } from "@/components/admin/admin-navigation";
import { authClient } from "@/lib/auth-client";

type AdminShellProps = {
  children: ReactNode;
  adminName: string;
  adminEmail: string;
  unreadNotifications: number;
};

export function AdminShell({ children, adminName, adminEmail, unreadNotifications }: AdminShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const navigationRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();

  const closeMobileMenu = useCallback(() => setMobileOpen(false), []);

  useEffect(() => {
    if (!mobileOpen) return;

    const navigationElement = navigationRef.current;
    const menuButtonElement = menuButtonRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    navigationElement?.querySelector<HTMLElement>("a[href], button:not(:disabled)")?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMobileMenu();
        menuButtonElement?.focus();
        return;
      }
      if (event.key !== "Tab" || !navigationElement) return;

      const focusableElements = Array.from(
        navigationElement.querySelectorAll<HTMLElement>("a[href], button:not(:disabled)"),
      );
      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];
      if (!first || !last) {
        event.preventDefault();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      if (document.activeElement instanceof HTMLElement && navigationElement?.contains(document.activeElement)) {
        menuButtonElement?.focus();
      }
    };
  }, [closeMobileMenu, mobileOpen]);

  async function handleSignOut() {
    setLogoutError("");
    const { error } = await authClient.signOut();
    if (error) {
      setLogoutError(error.message ?? "Unable to sign out.");
      return;
    }
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white p-5 lg:flex lg:flex-col">
          <AdminNavigation />
        </aside>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button type="button" aria-label="Close navigation" onClick={closeMobileMenu} className="absolute inset-0 bg-slate-950/40" />
            <div
              ref={navigationRef}
              role="dialog"
              aria-modal="true"
              aria-label="Admin navigation"
              className="relative flex h-full w-[min(20rem,85vw)] flex-col border-r border-slate-200 bg-white p-5 shadow-2xl"
            >
              <div className="mb-4 flex justify-end">
                <button
                  type="button"
                  onClick={closeMobileMenu}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
                >
                  Close menu
                </button>
              </div>
              <AdminNavigation onNavigate={closeMobileMenu} />
            </div>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin navigation"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">{adminName}</p>
              <p className="truncate text-xs text-slate-500">{adminEmail}</p>
            </div>

            <span className="relative inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600">
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadNotifications > 0 ? (
                <span className="rounded-full bg-[#0B82FF] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {unreadNotifications}
                </span>
              ) : (
                <span className="text-slate-400">0</span>
              )}
            </span>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </header>

          {logoutError ? (
            <p role="alert" className="border-b border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700 sm:px-6">
              {logoutError}
            </p>
          ) : null}

          <main className="flex-1">{children}</main>
        </div>
      </div>
    </div>
  );
}
