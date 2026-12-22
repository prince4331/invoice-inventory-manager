import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL must be set in your environment.");
}

const pool = new Pool({
  connectionString,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});
const adapter = new PrismaPg(pool);

// Bump this token whenever the Prisma schema changes in a way that should
// invalidate the dev-server's cached client (e.g. new model or field).
const PRISMA_CLIENT_VERSION = "2026-05-15-production-ready";

type PrismaGlobal = {
  prisma?: PrismaClient;
  prismaVersion?: string;
};
const globalForPrisma = globalThis as unknown as PrismaGlobal;

const existingPrisma =
  globalForPrisma.prismaVersion === PRISMA_CLIENT_VERSION ? globalForPrisma.prisma : undefined;

export const prisma = existingPrisma ?? new PrismaClient({ adapter });

// Always cache on globalThis to prevent multiple instances in production
globalForPrisma.prisma = prisma;
globalForPrisma.prismaVersion = PRISMA_CLIENT_VERSION;

// Graceful shutdown — close pool on process exit
function shutdownPool() {
  pool.end().catch(() => {});
}

process.on("SIGINT", shutdownPool);
process.on("SIGTERM", shutdownPool);
process.on("exit", shutdownPool);
