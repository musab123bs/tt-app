import type { ReactNode } from "react";

export function AdminPageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </div>
  );
}

const statusStyles: Record<string, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-700",
  COMPLETED: "bg-emerald-50 text-emerald-700",
  APPROVED: "bg-emerald-50 text-emerald-700",
  RESOLVED: "bg-emerald-50 text-emerald-700",
  PLAYER: "bg-slate-100 text-slate-600",
  COACH: "bg-slate-100 text-slate-600",
  SCORER: "bg-slate-100 text-slate-600",
  ADMIN: "bg-blue-50 text-blue-700",
  SUPER_ADMIN: "bg-indigo-100 text-indigo-700",
  SUSPENDED: "bg-amber-50 text-amber-700",
  RESTRICTED: "bg-orange-50 text-orange-700",
  DELETED: "bg-rose-50 text-rose-700",
  DRAFT: "bg-slate-100 text-slate-600",
  OPEN_REGISTRATION: "bg-blue-50 text-blue-700",
  REGISTRATION_CLOSED: "bg-slate-100 text-slate-700",
  IN_PROGRESS: "bg-blue-50 text-blue-700",
  SCHEDULED: "bg-slate-100 text-slate-700",
  CANCELLED: "bg-rose-50 text-rose-700",
  ABANDONED: "bg-rose-50 text-rose-700",
  PENDING: "bg-amber-50 text-amber-700",
  UNDER_REVIEW: "bg-blue-50 text-blue-700",
  REJECTED: "bg-slate-100 text-slate-600",
  NONE: "bg-slate-100 text-slate-500",
};

export function StatusBadge({ value }: { value: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
        statusStyles[value] ?? "bg-slate-100 text-slate-600"
      }`}
    >
      {value.replaceAll("_", " ")}
    </span>
  );
}

export function AdminStatCard({
  label,
  value,
  hint,
  accent = "blue",
}: {
  label: string;
  value: number | string;
  hint?: string;
  accent?: "blue" | "slate" | "emerald" | "amber" | "rose";
}) {
  const accents: Record<string, string> = {
    blue: "text-[#0B82FF]",
    slate: "text-slate-900",
    emerald: "text-emerald-600",
    amber: "text-amber-600",
    rose: "text-rose-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-2 text-3xl font-semibold tabular-nums ${accents[accent]}`}>{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

export function AdminPanel({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
      <div className="flex flex-col gap-2 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          {description ? <p className="mt-0.5 text-sm text-slate-500">{description}</p> : null}
        </div>
        {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
      </div>
      {children}
    </section>
  );
}

export function AdminTable({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
        {children}
      </table>
    </div>
  );
}

export function AdminTh({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <th scope="col" className={`px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 ${className}`}>
      {children}
    </th>
  );
}

export function AdminTd({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <td className={`px-5 py-3 align-middle text-slate-700 ${className}`}>{children}</td>;
}

export function AdminEmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="px-5 py-12 text-center">
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">{description}</p>
    </div>
  );
}

export function AdminErrorState({ message }: { message: string }) {
  return (
    <div role="alert" className="m-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
      {message}
    </div>
  );
}

export function AdminPagination({
  page,
  pageCount,
  total,
  query = "",
}: {
  page: number;
  pageCount: number;
  total: number;
  query?: string;
}) {
  const buildHref = (target: number) => {
    const params = new URLSearchParams(query);
    params.set("page", String(target));
    return `?${params.toString()}`;
  };

  if (pageCount <= 1) {
    return <p className="px-5 py-3 text-xs text-slate-500">{total} record{total === 1 ? "" : "s"}</p>;
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-5 py-3 text-xs text-slate-500">
      <p>
        Page {page} of {pageCount} · {total} record{total === 1 ? "" : "s"}
      </p>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <a
            href={buildHref(page - 1)}
            className="rounded-full border border-slate-200 px-3 py-1 font-medium text-slate-600 hover:bg-slate-100"
          >
            Previous
          </a>
        ) : null}
        {page < pageCount ? (
          <a
            href={buildHref(page + 1)}
            className="rounded-full border border-slate-200 px-3 py-1 font-medium text-slate-600 hover:bg-slate-100"
          >
            Next
          </a>
        ) : null}
      </div>
    </div>
  );
}
