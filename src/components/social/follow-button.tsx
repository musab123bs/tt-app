"use client";

import { UserCheck, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type FollowButtonProps = {
  playerId: string;
  initialFollowing: boolean;
  followerCount?: number;
  disabled?: boolean;
};

export function FollowButton({
  playerId,
  initialFollowing,
  followerCount = 0,
  disabled = false,
}: FollowButtonProps) {
  const router = useRouter();
  const [following, setFollowing] = useState(initialFollowing);
  const [count, setCount] = useState(followerCount);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/follows", {
        method: following ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId }),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? "Unable to update the follow.");
        return;
      }
      setFollowing((current) => !current);
      setCount((current) => Math.max(0, current + (following ? -1 : 1)));
      router.refresh();
    } catch {
      setError("The request could not be completed. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={pending || disabled}
        className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${
          following
            ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            : "bg-[#0B82FF] text-white hover:bg-[#096fe3]"
        }`}
      >
        {following ? (
          <UserCheck className="h-4 w-4" aria-hidden="true" />
        ) : (
          <UserPlus className="h-4 w-4" aria-hidden="true" />
        )}
        {pending ? "Working…" : following ? "Following" : "Follow"}
      </button>
      {count > 0 ? <span className="text-xs text-slate-500">{count} follower{count === 1 ? "" : "s"}</span> : null}
      {error ? (
        <span role="alert" className="text-xs text-red-600">
          {error}
        </span>
      ) : null}
    </span>
  );
}
