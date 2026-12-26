import Link from "next/link";
import { connection } from "next/server";

import { Button } from "@/components/ui/button";
import { getCurrentSession } from "@/lib/session";

export async function HomeSessionActions() {
  await connection();

  const session = await getCurrentSession();

  if (session) {
    return (
      <>
        <Link href="/dashboard">
          <Button variant="secondary">Dashboard</Button>
        </Link>
        <Link href="/matches/new">
          <Button>New match</Button>
        </Link>
      </>
    );
  }

  return (
    <>
      <Link href="/login">
        <Button variant="secondary">Sign in</Button>
      </Link>
      <Link href="/register">
        <Button>Join now</Button>
      </Link>
    </>
  );
}
