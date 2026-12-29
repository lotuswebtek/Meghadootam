import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client.js";

const connectionString = process.env.DATABASE_URL;

if (!connectionString && process.env.NODE_ENV !== "test" && process.env.VITEST !== "true") {
  throw new Error("DATABASE_URL is required");
}

const adapter = new PrismaPg({ connectionString: connectionString ?? "postgresql://127.0.0.1:5432/meghadootam_test" });

export const prisma = new PrismaClient({ adapter });
