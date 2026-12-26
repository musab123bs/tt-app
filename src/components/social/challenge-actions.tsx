"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type ChallengeView = {
  id: string;
  status: string;
  message: string | null;
  matchId: string | null;
  createdAt: string;
  inviter: { id: string; name: string };
  invitee: { id: string; name: string };
};

type ChallengeActionsProps = {
  incoming: ChallengeView[];
  outgoing: ChallengeView[];
};

export function ChallengeActions({ incoming, outgoing }: ChallengeActionsProps) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function respond(challengeId: string, action: "ACCEPT" | "DECLINE" | "CANCEL") {
    if (action === "CANCEL") {
      const confirmed = window.confirm(
        "Cancel this challenge?\n\nThe other player will be notified and no match will be created.",
      );
      if (!confirmed) return;
    }

    setPending(challengeId);
    setError("");
    try {
      const response = await fetch(`/api/challenges/${challengeId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? "Unable to update the challenge.");
        return;
      }
      router.refresh();
    } catch {
      setError("The request could not be completed. Try again.");
    } finally {
      setPending(null);
    }
  }

  const renderChallenge = (challenge: ChallengeView, direction: "incoming" | "outgoing") => (
    <li key={challenge.id} className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">
            {direction === "incoming" ? "From" : "To"}{" "}
            <Link href={`/players/${direction === "incoming" ? challenge.inviter.id : challenge.invitee.id}`} className="hover:text-blue-700">
              {direction === "incoming" ? challenge.inviter.name : challenge.invitee.name}
            </Link>
          </p>
          {challenge.message ? (
            <p className="mt-1 text-sm leading-6 text-slate-600">{challenge.message}</p>
          ) : null}
          <p className="mt-2 text-xs uppercase tracking-wide text-slate-400">
            {challenge.status.toLowerCase().replace("_", " ")} · {new Date(challenge.createdAt).toLocaleDateString()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {challenge.matchId ? (
            <Link
              href={`/matches/${challenge.matchId}`}
              className="rounded-full bg-[#0B82FF] px-4 py-2 text-sm font-medium text-white"
            >
              Open match
            </Link>
          ) : null}

          {direction === "incoming" && challenge.status === "PENDING" ? (
            <>
              <button
                type="button"
                onClick={() => respond(challenge.id, "ACCEPT")}
                disabled={pending === challenge.id}
                className="rounded-full bg-[#0B82FF] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {pending === challenge.id ? "Working…" : "Accept"}
              </button>
              <button
                type="button"
                onClick={() => respond(challenge.id, "DECLINE")}
                disabled={pending === challenge.id}
                className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-60"
              >
                Decline
              </button>
            </>
          ) : null}

          {direction === "outgoing" && challenge.status === "PENDING" ? (
            <button
              type="button"
              onClick={() => respond(challenge.id, "CANCEL")}
              disabled={pending === challenge.id}
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-60"
            >
              Cancel
            </button>
          ) : null}
        </div>
      </div>
    </li>
  );

  return (
    <div className="space-y-6">
      {error ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <section>
        <h2 className="text-lg font-semibold text-slate-900">Incoming</h2>
        {incoming.length === 0 ? (
          <p className="mt-2 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
            No challenges yet. Open a player profile to send one.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">{incoming.map((challenge) => renderChallenge(challenge, "incoming"))}</ul>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900">Sent</h2>
        {outgoing.length === 0 ? (
          <p className="mt-2 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
            You have not sent any challenges.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">{outgoing.map((challenge) => renderChallenge(challenge, "outgoing"))}</ul>
        )}
      </section>
    </div>
  );
}
