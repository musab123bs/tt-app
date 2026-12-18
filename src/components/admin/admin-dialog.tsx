"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";

export type AdminDialogField = {
  name: string;
  label: string;
  type?: "text" | "number" | "select" | "textarea" | "date";
  required?: boolean;
  placeholder?: string;
  options?: { value: string; label: string }[];
  defaultValue?: string;
  help?: string;
};

type AdminDialogProps = {
  trigger: ReactNode;
  title: string;
  description: string;
  endpoint: string;
  method?: "PATCH" | "POST" | "PUT";
  fields: AdminDialogField[];
  confirmLabel: string;
  destructive?: boolean;
  /** Extra payload merged into the request body. */
  payload?: Record<string, unknown>;
  successMessage?: string;
};

export function AdminDialog({
  trigger,
  title,
  description,
  endpoint,
  method = "PATCH",
  fields,
  confirmLabel,
  destructive = false,
  payload = {},
  successMessage = "Saved.",
}: AdminDialogProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    function handleClose() {
      setError("");
      setSuccess("");
    }

    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, []);

  function open() {
    setError("");
    setSuccess("");
    dialogRef.current?.showModal();
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    const body: Record<string, unknown> = { ...payload };
    for (const field of fields) {
      const raw = formData.get(field.name);
      if (raw === null) continue;
      const value = String(raw).trim();
      if (field.type === "number") {
        if (value === "") continue;
        body[field.name] = Number(value);
        continue;
      }
      if (field.type === "select" && value === "") continue;
      body[field.name] = value;
    }

    setPending(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "The request could not be completed.");
        return;
      }
      setSuccess(successMessage);
      router.refresh();
    } catch {
      setError("The request could not be completed. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <span onClick={open} className="inline-flex">
        {trigger}
      </span>
      <dialog
        ref={dialogRef}
        aria-label={title}
        className="m-auto w-[min(32rem,92vw)] rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-slate-950/40"
      >
        <form onSubmit={submit} className="p-6">
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>

          <div className="mt-5 space-y-4">
            {fields.map((field) => (
              <div key={field.name}>
                <label htmlFor={`admin-field-${field.name}`} className="mb-1 block text-sm font-medium text-slate-700">
                  {field.label}
                  {field.required ? <span className="ml-1 text-rose-500">*</span> : null}
                </label>
                {field.type === "textarea" ? (
                  <textarea
                    id={`admin-field-${field.name}`}
                    name={field.name}
                    rows={3}
                    required={field.required}
                    defaultValue={field.defaultValue}
                    placeholder={field.placeholder}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-[#0B82FF] focus:outline-none"
                  />
                ) : field.type === "select" ? (
                  <select
                    id={`admin-field-${field.name}`}
                    name={field.name}
                    required={field.required}
                    defaultValue={field.defaultValue}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#0B82FF] focus:outline-none"
                  >
                    {field.options?.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={`admin-field-${field.name}`}
                    name={field.name}
                    type={field.type ?? "text"}
                    required={field.required}
                    defaultValue={field.defaultValue}
                    placeholder={field.placeholder}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-[#0B82FF] focus:outline-none"
                  />
                )}
                {field.help ? <p className="mt-1 text-xs text-slate-500">{field.help}</p> : null}
              </div>
            ))}
          </div>

          {error ? (
            <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </p>
          ) : null}
          {success ? (
            <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              {success}
            </p>
          ) : null}

          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0B82FF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending}
              className={`rounded-full px-4 py-2 text-sm font-medium text-white transition disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                destructive ? "bg-rose-600 hover:bg-rose-700 focus-visible:outline-rose-600" : "bg-[#0B82FF] hover:bg-blue-700 focus-visible:outline-[#0B82FF]"
              }`}
            >
              {pending ? "Saving…" : confirmLabel}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
