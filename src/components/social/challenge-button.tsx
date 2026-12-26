"use client";

import { Swords } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type ChallengeButtonProps = {
  playerId: string;
  playerName: string;
  disabled?: boolean;
};

export function ChallengeButton({ playerId, playerName, disabled = false }: ChallengeButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function send() {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/challenges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId, message: message.trim() || null }),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? "Unable to send the challenge.");
        return;
      }
      setSent(true);
      setMessage("");
      router.refresh();
    } catch {
      setError("The request could not be completed. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        disabled={disabled}
        className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Swords className="h-4 w-4" aria-hidden="true" />
        Challenge
      </button>

      {open ? (
        <span className="flex w-full max-w-sm flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-3">
          {sent ? (
            <span className="text-sm text-emerald-700">
              Challenge sent. {playerName} will see it in their challenges.
            </span>
          ) : (
            <>
              <label className="text-xs font-medium text-slate-600" htmlFor="challenge-message">
                Message (optional)
              </label>
              <textarea
                id="challenge-message"
                value={message}
                maxLength={280}
                onChange={(event) => setMessage(event.target.value)}
                rows={2}
                placeholder={`Challenge ${playerName} to a match`}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#0B82FF]"
              />
              <span className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={send}
                  disabled={pending}
                  className="rounded-full bg-[#0B82FF] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                >
                  {pending ? "Sending…" : "Send challenge"}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600"
                >
                  Cancel
                </button>
              </span>
            </>
          )}
          {error ? (
            <span role="alert" className="text-xs text-red-600">
              {error}
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
