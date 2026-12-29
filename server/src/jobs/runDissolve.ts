import "dotenv/config";
import { dissolveExpiredNotes } from "./dissolveNotes.js";
import { prisma } from "../db.js";

const summary = await dissolveExpiredNotes();
console.log(JSON.stringify({ ...summary, hint: "Run again to confirm the job is idempotent." }));
await prisma.$disconnect();
