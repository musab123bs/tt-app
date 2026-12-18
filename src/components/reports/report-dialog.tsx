"use client";

import { useState } from "react";

const CATEGORIES = [
  { value: "INCORRECT_MATCH_RESULT", label: "Incorrect match result" },
  { value: "SUSPICIOUS_MATCH_ACTIVITY", label: "Suspicious match activity" },
  { value: "INAPPROPRIATE_PROFILE", label: "Inappropriate player profile" },
  { value: "TOURNAMENT_DISPUTE", label: "Tournament dispute" },
  { value: "OTHER", label: "Other platform issue" },
] as const;

const TARGET_TYPES = [
  { value: "MATCH", label: "Match" },
  { value: "PLAYER", label: "Player" },
  { value: "TOURNAMENT", label: "Tournament" },
  { value: "PLATFORM", label: "The platform itself" },
] as const;

export function ReportDialog({
  targetType,
  targetId,
  targetLabel,
}: {
  targetType: "MATCH" | "PLAYER" | "TOURNAMENT" | "PLATFORM";
  targetId?: string;
  targetLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<string>(CATEGORIES[0].value);
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, targetType, targetId: targetId ?? "", description }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? "Unable to submit the report.");
        return;
      }
      setSuccess("Report submitted. An administrator will review it.");
      setDescription("");
    } catch {
      setError("The request could not be completed. Try again.");
    } finally {
      setPending(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0B82FF]"
      >
        Report {targetLabel}
      </button>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
      <p className="text-sm font-semibold text-slate-900">Report {targetLabel}</p>
      <p className="mt-1 text-xs leading-5 text-slate-500">
        Reports are reviewed by platform administrators. Your description is shared with the moderation team.
      </p>

      <form onSubmit={submit} className="mt-4 space-y-3">
        <div>
          <label htmlFor="report-category" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Issue type
          </label>
          <select
            id="report-category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#0B82FF] focus:outline-none"
          >
            {CATEGORIES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="report-description" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            What happened?
          </label>
          <textarea
            id="report-description"
            rows={4}
            required
            minLength={10}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Describe the issue in at least 10 characters."
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-[#0B82FF] focus:outline-none"
          />
        </div>

        {error ? (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </p>
        ) : null}
        {success ? (
          <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
            {success}
          </p>
        ) : null}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-full border border-slate-200 px-4 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending}
            className="rounded-full bg-[#0B82FF] px-4 py-1.5 text-xs font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {pending ? "Submitting…" : "Submit report"}
          </button>
        </div>
      </form>
    </div>
  );
}
