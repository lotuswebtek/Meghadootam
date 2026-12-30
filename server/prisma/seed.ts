import "dotenv/config";
import { prisma } from "../src/db.js";
import { hashPassword } from "../src/auth/password.js";

const people = [
  { email: "mira@meghadootam.local", handle: "mira.notes", gender: "WOMAN" as const, city: "Mumbai", avatarId: "mira" },
  { email: "ira@meghadootam.local", handle: "ira.notes", gender: "WOMAN" as const, city: "Mumbai", avatarId: "ira" },
  { email: "tara@meghadootam.local", handle: "tara.notes", gender: "WOMAN" as const, city: "Pune", avatarId: "tara" },
  { email: "diya@meghadootam.local", handle: "diya.notes", gender: "WOMAN" as const, city: "Bengaluru", avatarId: "diya" },
  { email: "asha@meghadootam.local", handle: "asha.notes", gender: "WOMAN" as const, city: "Delhi NCR", avatarId: "asha" },
  { email: "meera@meghadootam.local", handle: "meera.notes", gender: "WOMAN" as const, city: "Pune", avatarId: "megha" },
  { email: "veer@meghadootam.local", handle: "veer.walks", gender: "MAN" as const, city: "Mumbai", avatarId: "veer" },
  { email: "kabir@meghadootam.local", handle: "kabir.path", gender: "MAN" as const, city: "Mumbai", avatarId: "kabir" },
  { email: "dev@meghadootam.local", handle: "dev.raga", gender: "MAN" as const, city: "Pune", avatarId: "dev" },
  { email: "om@meghadootam.local", handle: "om.notes", gender: "MAN" as const, city: "Bengaluru", avatarId: "om" },
  { email: "neel@meghadootam.local", handle: "neel.notes", gender: "MAN" as const, city: "Delhi NCR", avatarId: "neel" },
  { email: "arjun@meghadootam.local", handle: "arjun.notes", gender: "MAN" as const, city: "Mumbai", avatarId: "kabir" },
];

const notes = [
  {
    author: "ira.notes",
    title: "Sunday Gita reflection",
    description: "A calm reading circle. We sit with one chapter and share what stayed with us.",
    interestTags: ["Gita study", "Philosophy"],
    mode: "ONLINE" as const,
    hoursLeft: 20,
  },
  {
    author: "veer.walks",
    title: "Andheri temple walk",
    description: "A slow Saturday walk for members in Mumbai. We meet as a group of six.",
    interestTags: ["Temple heritage", "Nature walks"],
    mode: "IN_PERSON" as const,
    city: "Mumbai",
    hoursLeft: 18,
  },
  {
    author: "tara.notes",
    title: "Pune yoga at dawn",
    description: "A gentle sunrise practice for verified members in Pune.",
    interestTags: ["Yoga"],
    mode: "IN_PERSON" as const,
    city: "Pune",
    hoursLeft: 16,
  },
  {
    author: "diya.notes",
    title: "Online kirtan evening",
    description: "A worldwide singing circle. Cameras optional, kindness required.",
    interestTags: ["Classical music", "Festivals"],
    mode: "ONLINE" as const,
    hoursLeft: 22,
  },
];

async function main() {
  const databaseUrl = process.env.DATABASE_URL ?? "";
  if (/railway|rlwy\.net|neon\.tech|amazonaws\.com/i.test(databaseUrl) && process.env.ALLOW_SEED !== "true") {
    throw new Error("Refusing to seed a hosted database. Use a local database, or set ALLOW_SEED=true only for staging.");
  }

  const passwordHash = await hashPassword("CloudNote1");

  for (const person of people) {
    await prisma.user.upsert({
      where: { displayHandle: person.handle },
      update: {
        gender: person.gender,
        city: person.city,
        verifiedCity: person.city,
        avatarId: person.avatarId,
        verificationStatus: "VERIFIED",
        onboardingComplete: true,
      },
      create: {
        firebaseUid: `dev:${person.email}`,
        displayHandle: person.handle,
        gender: person.gender,
        city: person.city,
        verifiedCity: person.city,
        neighborhood: person.city === "Mumbai" ? "Andheri" : person.city === "Pune" ? "Kothrud" : "Central",
        avatarId: person.avatarId,
        interestTags: ["Gita study", "Yoga", "Classical music", "Temple heritage"],
        verificationStatus: "VERIFIED",
        onboardingComplete: true,
        privateProfile: {
          create: {
            email: person.email,
            legalName: person.handle,
            passwordHash,
          },
        },
      },
    });
  }

  for (const note of notes) {
    const author = await prisma.user.findUniqueOrThrow({ where: { displayHandle: note.author } });
    const existing = await prisma.cloudNote.findFirst({ where: { title: note.title } });
    if (existing) continue;
    await prisma.cloudNote.create({
      data: {
        authorId: author.id,
        title: note.title,
        description: note.description,
        interestTags: note.interestTags,
        mode: note.mode,
        city: note.mode === "IN_PERSON" ? note.city : null,
        expiresAt: new Date(Date.now() + note.hoursLeft * 60 * 60 * 1000),
        joins: { create: { userId: author.id } },
      },
    });
  }

  console.log(
    JSON.stringify({
      seed: "meghadootam",
      users: people.length,
      women: people.filter((person) => person.gender === "WOMAN").length,
      men: people.filter((person) => person.gender === "MAN").length,
      notes: notes.length,
    }),
  );
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
