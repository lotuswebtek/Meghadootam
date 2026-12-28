import "dotenv/config";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../db.js";
import { joinNote } from "./joinNote.js";

const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)("last-spot race", () => {
  const ids: string[] = [];
  let noteId = "";

  beforeAll(async () => {
    process.env.DEV_BYPASS_VERIFICATION = "true";
    const stamp = Date.now();

    for (let i = 0; i < 5; i += 1) {
      const user = await prisma.user.create({
        data: {
          firebaseUid: `race-${stamp}-${i}`,
          displayHandle: `race_${stamp}_${i}`,
          gender: i < 3 ? "MAN" : "WOMAN",
          city: "Mumbai",
          avatarId: "megha",
          interestTags: ["Yoga"],
          verificationStatus: "VERIFIED",
          onboardingComplete: true,
        },
      });
      ids.push(user.id);
    }

    const author = await prisma.user.create({
      data: {
        firebaseUid: `race-${stamp}-author`,
        displayHandle: `race_${stamp}_author`,
        gender: "WOMAN",
        city: "Mumbai",
        avatarId: "diya",
        interestTags: ["Yoga"],
        verificationStatus: "VERIFIED",
        onboardingComplete: true,
      },
    });
    ids.push(author.id);

    const note = await prisma.cloudNote.create({
      data: {
        authorId: author.id,
        title: "Race cloud",
        description: "Two women race for the last place.",
        interestTags: ["Yoga"],
        mode: "ONLINE",
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        joins: {
          create: ids.slice(0, 5).map((userId) => ({ userId })),
        },
      },
    });
    noteId = note.id;

    const challengerA = await prisma.user.create({
      data: {
        firebaseUid: `race-${stamp}-a`,
        displayHandle: `race_${stamp}_a`,
        gender: "WOMAN",
        city: "Mumbai",
        avatarId: "ira",
        interestTags: ["Yoga"],
        verificationStatus: "VERIFIED",
        onboardingComplete: true,
      },
    });
    const challengerB = await prisma.user.create({
      data: {
        firebaseUid: `race-${stamp}-b`,
        displayHandle: `race_${stamp}_b`,
        gender: "WOMAN",
        city: "Mumbai",
        avatarId: "tara",
        interestTags: ["Yoga"],
        verificationStatus: "VERIFIED",
        onboardingComplete: true,
      },
    });
    ids.push(challengerA.id, challengerB.id);
  });

  afterAll(async () => {
    await prisma.lounge.deleteMany({ where: { noteId } });
    await prisma.cloudNote.deleteMany({ where: { id: noteId } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
  });

  it("lets only one of two members take the last woman place", async () => {
    const [first, second] = await Promise.all([joinNote(noteId, ids[6]), joinNote(noteId, ids[7])]);
    const wins = [first, second].filter((result) => result.ok);
    const losses = [first, second].filter((result) => !result.ok);
    expect(wins).toHaveLength(1);
    expect(losses).toHaveLength(1);

    const joins = await prisma.noteJoin.count({ where: { noteId } });
    expect(joins).toBe(6);
  });
});
