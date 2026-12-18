"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";

type AdminActionProps = {
  endpoint: string;
  body: Record<string, unknown>;
  confirmMessage: string;
  confirmTitle: string;
  confirmBody: string;
  label: string;
  variant?: "primary" | "secondary";
  onDone?: () => void;
};

export function AdminActionButton({
  endpoint,
  body,
  confirmMessage,
  confirmTitle,
  confirmBody,
  label,
  variant = "secondary",
  onDone,
}: AdminActionProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function run() {
    const confirmed = window.confirm(`${confirmTitle}\n\n${confirmBody}`);
    if (!confirmed) return;

    setPending(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? confirmMessage);
        return;
      }
      onDone?.();
      router.refresh();
    } catch {
      setError("The request could not be completed. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Button type="button" variant={variant} onClick={run} disabled={pending} className="text-xs">
        {pending ? "Working…" : label}
      </Button>
      {error ? (
        <span role="alert" className="max-w-xs text-[11px] leading-4 text-rose-600">
          {error}
        </span>
      ) : null}
    </span>
  );
}
