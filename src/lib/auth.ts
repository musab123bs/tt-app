import { prismaAdapter } from "@better-auth/prisma-adapter";
import { betterAuth } from "better-auth";
import { nextCookies, toNextJsHandler } from "better-auth/next-js";

import { getPrismaClient } from "@/lib/prisma";

const prisma = getPrismaClient();

if (!prisma) {
  throw new Error(
    "DATABASE_URL is not configured. Set it in your .env file before starting the server."
  );
}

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


export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  database: prismaAdapter(prisma, { provider: "postgresql" }),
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
          await prisma.playerProfile.upsert({
            where: { userId: user.id },
            create: { userId: user.id, fullName: user.name, level: "BEGINNER" },
            update: {},
          });

          // Super Admin access is granted from server-side configuration only.
          if (superAdminEmails.has(user.email.toLowerCase())) {
            await prisma.user.update({ where: { id: user.id }, data: { role: "SUPER_ADMIN" } });
          }
        },
      },
    },
  },
  plugins: [nextCookies()],
});

export const authHandler = toNextJsHandler(auth);
