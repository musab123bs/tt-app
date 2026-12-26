"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type AnnouncementFormProps = {
  onPublished?: () => void;
};

export function AnnouncementForm({ onPublished }: AnnouncementFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function publish(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/admin/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          body: body.trim(),
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? "Unable to publish the announcement.");
        return;
      }
      setTitle("");
      setBody("");
      setExpiresAt("");
      setSuccess("Announcement published and delivered to active players.");
      onPublished?.();
      router.refresh();
    } catch {
      setError("The request could not be completed. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={publish} className="space-y-4">
      <div>
        <label htmlFor="announcement-title" className="text-sm font-medium text-slate-700">
          Title
        </label>
        <input
          id="announcement-title"
          value={title}
          maxLength={120}
          onChange={(event) => setTitle(event.target.value)}
          required
          placeholder="Season schedule published"
          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#0B82FF]"
        />
      </div>

      <div>
        <label htmlFor="announcement-body" className="text-sm font-medium text-slate-700">
          Message
        </label>
        <textarea
          id="announcement-body"
          value={body}
          rows={4}
          maxLength={2000}
          onChange={(event) => setBody(event.target.value)}
          required
          placeholder="Tell players what changed and when it takes effect."
          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#0B82FF]"
        />
      </div>

      <div>
        <label htmlFor="announcement-expires" className="text-sm font-medium text-slate-700">
          Expires at (optional)
        </label>
        <input
          id="announcement-expires"
          type="datetime-local"
          value={expiresAt}
          onChange={(event) => setExpiresAt(event.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#0B82FF]"
        />
        <p className="mt-1 text-xs text-slate-500">
          Expired announcements are hidden from players but remain in the audit trail.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-[#0B82FF] px-5 py-2.5 text-sm font-medium text-white disabled:opacity-60"
        >
          {pending ? "Publishing…" : "Publish announcement"}
        </button>
        {success ? (
          <span role="status" className="text-sm text-emerald-700">
            {success}
          </span>
        ) : null}
        {error ? (
          <span role="alert" className="text-sm text-red-600">
            {error}
          </span>
        ) : null}
      </div>
    </form>
  );
}
