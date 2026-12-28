import "dotenv/config";
import { prisma } from "../src/db.js";
import { hashPassword } from "../src/auth/password.js";

const people = [
  { email: "mira@meghadootam.local", handle: "mira.notes", gender: "WOMAN" as const, city: "Mumbai" },
  { email: "ira@meghadootam.local", handle: "ira.notes", gender: "WOMAN" as const, city: "Mumbai" },
  { email: "tara@meghadootam.local", handle: "tara.notes", gender: "WOMAN" as const, city: "Pune" },
  { email: "veer@meghadootam.local", handle: "veer.walks", gender: "MAN" as const, city: "Mumbai" },
  { email: "kabir@meghadootam.local", handle: "kabir.path", gender: "MAN" as const, city: "Mumbai" },
  { email: "dev@meghadootam.local", handle: "dev.raga", gender: "MAN" as const, city: "Pune" },
];

async function main() {
  const passwordHash = await hashPassword("CloudNote1");

  for (const person of people) {
    await prisma.user.upsert({
      where: { displayHandle: person.handle },
      update: {},
      create: {
        firebaseUid: `dev:${person.email}`,
        displayHandle: person.handle,
        gender: person.gender,
        city: person.city,
        neighborhood: person.city === "Mumbai" ? "Andheri" : "Kothrud",
        avatarId: person.gender === "WOMAN" ? "mira" : "veer",
        interestTags: ["Gita study", "Yoga", "Classical music"],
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

  const author = await prisma.user.findUniqueOrThrow({ where: { displayHandle: "ira.notes" } });
  const existing = await prisma.cloudNote.findFirst({ where: { title: "Sunday Gita reflection" } });
  if (!existing) {
    await prisma.cloudNote.create({
      data: {
        authorId: author.id,
        title: "Sunday Gita reflection",
        description: "A calm reading circle. We sit with one chapter and share what stayed with us.",
        interestTags: ["Gita study", "Philosophy"],
        mode: "ONLINE",
        expiresAt: new Date(Date.now() + 20 * 60 * 60 * 1000),
        joins: { create: { userId: author.id } },
      },
    });
  }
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
