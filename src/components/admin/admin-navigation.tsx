"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChartNoAxesCombined,
  FileClock,
  Flag,
  Gavel,
  History,
  Megaphone,
  Settings,
  ShieldCheck,
  Swords,
  Trophy,
  UserRound,
  Users,
} from "lucide-react";

const navigation = [
  { label: "Overview", href: "/admin", icon: ShieldCheck },
  { label: "Users", href: "/admin/users", icon: Users },
  { label: "Players", href: "/admin/players", icon: UserRound },
  { label: "Matches", href: "/admin/matches", icon: Swords },
  { label: "Tournaments", href: "/admin/tournaments", icon: Trophy },
  { label: "Reports & Disputes", href: "/admin/reports", icon: Flag },
  { label: "Moderation", href: "/admin/moderation", icon: Gavel },
  { label: "Rankings", href: "/admin/rankings", icon: ChartNoAxesCombined },
  { label: "Announcements", href: "/admin/announcements", icon: Megaphone },
  { label: "Platform Settings", href: "/admin/settings", icon: Settings },
  { label: "Audit Logs", href: "/admin/audit-logs", icon: History },
] as const;

export function AdminNavigation({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <>
      <div className="mb-7 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-base font-semibold text-slate-900">Admin Console</p>
          <p className="text-xs text-slate-500">Platform management</p>
        </div>
      </div>

      <nav aria-label="Admin navigation" className="space-y-1">
        {navigation.map((item) => {
          const Icon = item.icon;
          const active = item.href === "/admin"
            ? pathname === "/admin"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div className="mb-2 flex items-center gap-2 text-slate-900">
          <FileClock className="h-4 w-4 text-slate-500" aria-hidden="true" />
          <span className="text-sm font-semibold">Accountability</span>
        </div>
        <p className="text-xs leading-5 text-slate-600">
          Every administrative change is recorded in the audit log with the acting administrator,
          the previous value and the reason.
        </p>
      </div>
    </>
  );
}
