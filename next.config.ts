import type { NextConfig } from "next";

/**
 * Server-only secrets can be baked into the server bundle for hosts that do
 * not support runtime environment variables. The values are only inlined
 * when `INLINE_RUNTIME_ENV=1` is set for the build, and they are never
 * exposed to the browser because no client module reads them.
 */
const inlinedServerEnv =
  process.env.INLINE_RUNTIME_ENV === "1"
    ? {
        DATABASE_URL: process.env.DATABASE_URL ?? "",
        BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET ?? "",
        SUPER_ADMIN_EMAILS: process.env.SUPER_ADMIN_EMAILS ?? "",
        LEADERBOARD_MIN_MATCHES: process.env.LEADERBOARD_MIN_MATCHES ?? "",
      }
    : undefined;

const nextConfig: NextConfig = {
  /* config options here */
  distDir: process.env.NEXT_BUILD_DIST_DIR || ".next",
  ...(inlinedServerEnv ? { env: inlinedServerEnv } : {}),
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins: ["e2b.app", "agent37.app", "on.boat.dev", "*.e2b.app", "*.agent37.app", "*.on.boat.dev"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
