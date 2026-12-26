import { PrismaClient } from "@/generated/prisma";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export function getPrismaClient() {
  const url = process.env.DATABASE_URL;

  if (!url) {
    return null;
  }

  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient({
      // The datasource URL is passed explicitly instead of relying on the
      // generated client reading `process.env.DATABASE_URL` at runtime. Hosts
      // that inline server secrets at build time then work exactly like hosts
      // that provide real runtime environment variables.
      datasources: { db: { url } },
      log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    });
  }

  return globalForPrisma.prisma;
}
