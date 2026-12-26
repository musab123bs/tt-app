import { prismaAdapter } from "@better-auth/prisma-adapter";
import { betterAuth } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { nextCookies, toNextJsHandler } from "better-auth/next-js";

import { getPrismaClient } from "@/lib/prisma";

const prisma = getPrismaClient();

if (!prisma) {
  throw new Error(
    "DATABASE_URL is not configured. Set it in your .env file before starting the server."
  );
}

const db = prisma;

/**
 * Emails that are allowed to hold the Super Admin role. The list is read from
 * the environment on the server so a client can never assign itself the role.
 */
const superAdminEmails = new Set(
  (process.env.SUPER_ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
);

/**
 * Grants the Super Admin role when the account email is listed in
 * `SUPER_ADMIN_EMAILS`. This is the only path that can assign the role, and
 * it only ever runs on the server.
 */
async function syncSuperAdminRole(userId: string, email: string) {
  if (!superAdminEmails.has(email.trim().toLowerCase())) return;

  await db.user.updateMany({
    where: { id: userId, role: { not: "SUPER_ADMIN" } },
    data: { role: "SUPER_ADMIN" },
  });
}

/**
 * Fallback origin used only when the request host cannot be resolved. On
 * Vercel the deployment URL is known from the environment, so the fallback
 * points at the real deployment instead of the local development port.
 */
function resolveFallbackOrigin() {
  // On Vercel the deployment URL is known from the environment, so the
  // fallback points at the real deployment instead of the local development
  // port that the checked-in .env file carries.
  const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelUrl) return `https://${vercelUrl}`;

  const vercelDeploymentUrl = process.env.VERCEL_URL?.trim();
  if (vercelDeploymentUrl) return `https://${vercelDeploymentUrl}`;

  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured;

  return "http://localhost:4000";
}

export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET,
  // The app can be served from any host (local dev, preview URL, production),
  // so the base URL is resolved per request from the incoming host instead of
  // being pinned to one origin and one port.
  baseURL: {
    allowedHosts: ["*"],
    fallback: resolveFallbackOrigin(),
  },
  // Trust sign in / sign up requests coming from the host the app is served on.
  trustedOrigins: ["http://*", "https://*"],
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    minPasswordLength: 8,
    maxPasswordLength: 72,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        input: false,
        defaultValue: "PLAYER",
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        // The dashboard and profile API assume that every registered account
        // has a player profile. Create it as part of Better Auth's account
        // creation lifecycle, with ownership derived from the new user.
        after: async (user) => {
          await db.playerProfile.upsert({
            where: { userId: user.id },
            create: { userId: user.id, fullName: user.name, level: "BEGINNER" },
            update: {},
          });

          // Super Admin access is granted from server-side configuration only.
          await syncSuperAdminRole(user.id, user.email);
        },
      },
    },
  },
  hooks: {
    // The allow list is also applied on sign in so an account created before
    // the list was configured still receives the role on its next login.
    after: createAuthMiddleware(async (ctx) => {
      if (!ctx.path.startsWith("/sign-in") && !ctx.path.startsWith("/callback/")) return;

      const newSession = ctx.context.newSession;
      if (!newSession?.user?.email) return;

      await syncSuperAdminRole(newSession.user.id, newSession.user.email);
    }),
  },
  plugins: [nextCookies()],
});

export const authHandler = toNextJsHandler(auth);
