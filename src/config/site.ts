/**
 * The canonical origin of the deployment. On Vercel the deployment URL comes
 * from the environment, so the app never points at the local development port
 * in production.
 */
function resolveSiteUrl() {
  const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelUrl) return `https://${vercelUrl}`;

  const vercelDeploymentUrl = process.env.VERCEL_URL?.trim();
  if (vercelDeploymentUrl) return `https://${vercelDeploymentUrl}`;

  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:4000";
}

export const siteConfig = {
  name: "Table Tennis Analytics",
  description:
    "A modern foundation for managing players, match records, and performance analytics.",
  url: resolveSiteUrl(),
  primaryColor: "#0B82FF",
  navItems: [
    { label: "Home", href: "/" },
    { label: "Dashboard", href: "/dashboard" },
    { label: "Create Match", href: "/matches/new" },
    { label: "My Matches", href: "/matches" },
    { label: "Tournaments", href: "/tournaments" },
    { label: "Compare Players", href: "/compare" },
    { label: "Leaderboard", href: "/leaderboard" },
  ],
};
