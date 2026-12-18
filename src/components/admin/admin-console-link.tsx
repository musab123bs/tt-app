"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";

import { authClient } from "@/lib/auth-client";

/**
 * Renders the admin console link only for Super Admin accounts. The link is
 * a convenience: every admin route and API re-checks the role on the server.
 */
export function AdminConsoleLink() {
  const { data: session } = authClient.useSession();

  if (session?.user?.role !== "SUPER_ADMIN") return null;

  return (
    <Link
      href="/admin"
      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0B82FF]"
    >
      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
      Admin console
    </Link>
  );
}
