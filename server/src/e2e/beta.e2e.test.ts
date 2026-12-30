import "dotenv/config";
import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../db.js";
import { dissolveExpiredNotes } from "../jobs/dissolveNotes.js";

function hostedDatabase(url: string) {
  return /railway|rlwy\.net|neon\.tech|amazonaws\.com/i.test(url);
}

const databaseUrl = process.env.DATABASE_URL ?? "";
const hasDb = Boolean(databaseUrl) && (!hostedDatabase(databaseUrl) || process.env.ALLOW_E2E === "true");
const stamp = Date.now();

async function databaseReady() {
  if (!hasDb) return false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

const ready = await databaseReady();

type Session = { token: string; handle: string; gender: "MAN" | "WOMAN" };

async function json(base: string, path: string, init: RequestInit = {}) {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const body = await response.json().catch(() => ({}));
  return { status: response.status, body };
}

describe.skipIf(!ready)("closed beta journey", () => {
  let server: Server;
  let base = "";
  const sessions: Session[] = [];
  let noteId = "";
  let loungeId = "";
  let dissolveNoteId = "";

  beforeAll(async () => {
    process.env.NODE_ENV = "test";
    process.env.AUTH_MODE = "dev";
    process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-for-e2e";
    process.env.DEV_BYPASS_VERIFICATION = "false";
    delete process.env.PERSONA_API_KEY;

    const { app } = await import("../index.js");
    server = createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Could not start the test API.");
    base = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    const emails = Array.from({ length: 7 }, (_, index) => `e2e.${stamp}.${index}@meghadootam.local`);
    const profiles = await prisma.privateProfile.findMany({ where: { email: { in: emails } } });
    const userIds = profiles.map((profile) => profile.userId);
    if (userIds.length) {
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
    await prisma.$disconnect();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  async function registerMember(index: number, gender: "MAN" | "WOMAN") {
    const email = `e2e.${stamp}.${index}@meghadootam.local`;
    const registered = await json(base, "/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password: "CloudNote1", legalName: `E2E ${index}` }),
    });
    expect(registered.status).toBe(201);
    const token = registered.body.token as string;
    const handle = `e2e${stamp}${index}`;

    const onboarded = await json(base, "/me", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        displayHandle: handle,
        gender,
        city: "Mumbai",
        avatarId: gender === "WOMAN" ? "mira" : "veer",
        interestTags: ["Yoga"],
      }),
    });
    expect(onboarded.status).toBe(200);
    expect(onboarded.body.email).toBeUndefined();
    expect(onboarded.body.legalName).toBeUndefined();

    const verified = await json(base, "/verification/sandbox", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ city: "Mumbai" }),
    });
    expect(verified.status).toBe(200);
    expect(verified.body.verified).toBe(true);

    sessions.push({ token, handle, gender });
    return token;
  }

  it("signs up, verifies, fills a 3+3 cloud, chats, and dissolves an unfinished note", async () => {
    await registerMember(0, "WOMAN");
    await registerMember(1, "WOMAN");
    await registerMember(2, "MAN");
    await registerMember(3, "MAN");
    await registerMember(4, "MAN");
    await registerMember(5, "WOMAN");

    const author = sessions[0];
    const created = await json(base, "/notes", {
      method: "POST",
      headers: { Authorization: `Bearer ${author.token}` },
      body: JSON.stringify({
        title: "E2E sunrise yoga",
        description: "Six verified members gather for a calm online practice.",
        interestTags: ["Yoga"],
        mode: "ONLINE",
      }),
    });
    expect(created.status).toBe(201);
    noteId = created.body.id as string;

    for (const member of sessions.slice(1)) {
      const joined = await json(base, `/notes/${noteId}/join`, {
        method: "POST",
        headers: { Authorization: `Bearer ${member.token}` },
      });
      expect(joined.status).toBe(200);
    }

    const filled = await json(base, `/notes/${noteId}`, {
      headers: { Authorization: `Bearer ${author.token}` },
    });
    expect(filled.body.status).toBe("FILLED");
    expect(filled.body.lounge?.id).toBeTruthy();
    loungeId = filled.body.lounge.id as string;

    const chat = await json(base, `/lounges/${loungeId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${author.token}` },
      body: JSON.stringify({ body: "Welcome, friends. See you in the lounge." }),
    });
    expect(chat.status).toBe(201);

    const history = await json(base, `/lounges/${loungeId}/messages`, {
      headers: { Authorization: `Bearer ${sessions[1].token}` },
    });
    expect(history.status).toBe(200);
    expect(history.body.messages.some((message: { body: string }) => message.body.includes("Welcome"))).toBe(true);
    expect(JSON.stringify(history.body)).not.toMatch(/legalName|@meghadootam\.local/);

    const leftover = await json(base, "/notes", {
      method: "POST",
      headers: { Authorization: `Bearer ${author.token}` },
      body: JSON.stringify({
        title: "E2E unfinished cloud",
        description: "This note should drift away when the quota is missed.",
        interestTags: ["Yoga"],
        mode: "ONLINE",
      }),
    });
    dissolveNoteId = leftover.body.id as string;
    await prisma.cloudNote.update({
      where: { id: dissolveNoteId },
      data: { expiresAt: new Date(Date.now() - 60_000) },
    });

    const summary = await dissolveExpiredNotes();
    expect(summary.dissolved).toBeGreaterThanOrEqual(1);

    const gone = await json(base, `/notes/${dissolveNoteId}`, {
      headers: { Authorization: `Bearer ${author.token}` },
    });
    expect(gone.status).toBe(404);

    const feed = await json(base, "/notes/feed", {
      headers: { Authorization: `Bearer ${author.token}` },
    });
    expect(feed.body.some((note: { id: string }) => note.id === dissolveNoteId)).toBe(false);
  });
});
