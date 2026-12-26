"use client";

import { useState } from "react";

const CATEGORY_LABELS: Record<string, string> = {
  MATCH: "Match results and scheduling",
  TOURNAMENT: "Tournament updates",
  CHALLENGE: "Match challenges",
  FOLLOW: "New followers",
  ACHIEVEMENT: "Achievements and milestones",
  ANNOUNCEMENT: "Platform announcements",
};

const MANDATORY_LABELS: Record<string, string> = {
  MODERATION: "Moderation decisions about your account",
  REPORT: "Updates on reports you submitted or that affect you",
};

type CategoryState = Record<string, boolean>;

type NotificationPreferencesProps = {
  initialCategories: CategoryState;
};

export function NotificationPreferences({ initialCategories }: NotificationPreferencesProps) {
  const [categories, setCategories] = useState<CategoryState>(initialCategories);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");

  function toggle(key: string) {
    setCategories((current) => ({ ...current, [key]: !current[key] }));
    setStatus("idle");
  }

  async function save() {
    setStatus("saving");
    setMessage("");
    try {
      const response = await fetch("/api/notifications/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categories }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        categories?: CategoryState;
        error?: string;
      };
      if (!response.ok) {
        setStatus("error");
        setMessage(payload.error ?? "Unable to save your preferences.");
        return;
      }
      if (payload.categories) setCategories(payload.categories);
      setStatus("saved");
      setMessage("Preferences saved.");
    } catch {
      setStatus("error");
      setMessage("The request could not be completed. Try again.");
    }
  }

  return (
    <section className="mt-6 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_20px_45px_rgba(15,23,42,0.06)]">
      <h2 className="text-lg font-semibold text-slate-900">Notification preferences</h2>
      <p className="mt-1 text-sm text-slate-500">
        Choose which updates you want to receive. Moderation and report updates are always sent.
      </p>

      <ul className="mt-5 space-y-2">
        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
          <li key={key}>
            <label className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={categories[key] !== false}
                onChange={() => toggle(key)}
                className="h-4 w-4 accent-[#0B82FF]"
              />
              {label}
            </label>
          </li>
        ))}
      </ul>

      <ul className="mt-3 space-y-2">
        {Object.entries(MANDATORY_LABELS).map(([key, label]) => (
          <li key={key}>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
              <input
                type="checkbox"
                checked
                disabled
                aria-describedby={`mandatory-${key}`}
                className="h-4 w-4 accent-[#0B82FF]"
              />
              <span>{label}</span>
              <span id={`mandatory-${key}`} className="ml-auto text-xs uppercase tracking-wide text-slate-400">
                Always on
              </span>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={status === "saving"}
          className="rounded-full bg-[#0B82FF] px-5 py-2.5 text-sm font-medium text-white disabled:opacity-60"
        >
          {status === "saving" ? "Saving…" : "Save preferences"}
        </button>
        {message ? (
          <span
            role="status"
            className={status === "error" ? "text-sm text-red-600" : "text-sm text-emerald-700"}
          >
            {message}
          </span>
        ) : null}
      </div>
    </section>
  );
}
