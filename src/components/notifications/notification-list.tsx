"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCheck } from "lucide-react";
import { useState } from "react";

type NotificationItem = {
  id: string;
  title: string;
  body: string;
  link: string | null;
  category: string;
  readAt: string | null;
  createdAt: string;
};

type NotificationListProps = {
  items: NotificationItem[];
  total: number;
  page: number;
  pageCount: number;
  onlyUnread: boolean;
};

function relativeTime(value: string) {
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.round(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(value).toLocaleDateString();
}

export function NotificationList({
  items,
  total,
  page,
  pageCount,
  onlyUnread,
}: NotificationListProps) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function markRead(id: string) {
    setPending(id);
    setError("");
    try {
      const response = await fetch(`/api/notifications/${id}/read`, { method: "POST" });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        setError(payload.error ?? "Unable to mark the notification as read.");
        return;
      }
      window.dispatchEvent(new Event("notifications-updated"));
      router.refresh();
    } catch {
      setError("The request could not be completed. Try again.");
    } finally {
      setPending(null);
    }
  }

  async function markAllRead() {
    setPending("all");
    setError("");
    try {
      const response = await fetch("/api/notifications/read-all", { method: "POST" });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        setError(payload.error ?? "Unable to mark your notifications as read.");
        return;
      }
      window.dispatchEvent(new Event("notifications-updated"));
      router.refresh();
    } catch {
      setError("The request could not be completed. Try again.");
    } finally {
      setPending(null);
    }
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <h2 className="font-semibold">{onlyUnread ? "Nothing unread" : "No notifications yet"}</h2>
        <p className="mt-2 text-sm text-slate-500">
          Match results, challenges, tournament updates and announcements will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">{total} notification{total === 1 ? "" : "s"}</p>
        <button
          type="button"
          onClick={markAllRead}
          disabled={pending === "all"}
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
        >
          <CheckCheck className="h-4 w-4" aria-hidden="true" />
          {pending === "all" ? "Working…" : "Mark all as read"}
        </button>
      </div>

      {error ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <ul className="space-y-2">
        {items.map((item) => (
          <li
            key={item.id}
            className={`rounded-2xl border p-4 transition ${
              item.readAt
                ? "border-slate-200 bg-white"
                : "border-blue-200 bg-blue-50/60"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">
                  {item.link ? (
                    <Link href={item.link} className="hover:text-blue-700">
                      {item.title}
                    </Link>
                  ) : (
                    item.title
                  )}
                </p>
                <p className="mt-1 text-sm leading-6 text-slate-600">{item.body}</p>
                <p className="mt-2 text-xs text-slate-400">
                  {item.category.toLowerCase()} · {relativeTime(item.createdAt)}
                </p>
              </div>
              {!item.readAt ? (
                <button
                  type="button"
                  onClick={() => markRead(item.id)}
                  disabled={pending === item.id}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                >
                  {pending === item.id ? "Working…" : "Mark read"}
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>

      {pageCount > 1 ? (
        <div className="flex items-center justify-between pt-2 text-sm text-slate-600">
          <Link
            href={`/notifications?page=${Math.max(page - 1, 1)}&unread=${onlyUnread}`}
            className={`rounded-full border border-slate-200 bg-white px-4 py-2 font-medium ${
              page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-slate-50"
            }`}
          >
            Previous
          </Link>
          <span>
            Page {page} of {pageCount}
          </span>
          <Link
            href={`/notifications?page=${Math.min(page + 1, pageCount)}&unread=${onlyUnread}`}
            className={`rounded-full border border-slate-200 bg-white px-4 py-2 font-medium ${
              page >= pageCount ? "pointer-events-none opacity-40" : "hover:bg-slate-50"
            }`}
          >
            Next
          </Link>
        </div>
      ) : null}
    </div>
  );
}
