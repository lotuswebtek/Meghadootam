import { prisma } from "../db.js";

function temporaryHandle(): string {
  return `cloud_${Math.random().toString(36).slice(2, 8)}`;
}

export async function ensureUserFromIdentity(input: {
  firebaseUid: string;
  email?: string | null;
  legalName?: string | null;
}) {
  const existing = await prisma.user.findUnique({
    where: { firebaseUid: input.firebaseUid },
    include: { privateProfile: true },
  });
  if (existing) return existing;

  let handle = temporaryHandle();
  while (await prisma.user.findUnique({ where: { displayHandle: handle } })) {
    handle = temporaryHandle();
  }

  return prisma.user.create({
    data: {
      firebaseUid: input.firebaseUid,
      displayHandle: handle,
      interestTags: [],
      privateProfile: {
        create: {
          email: input.email ?? null,
          legalName: input.legalName ?? null,
        },
      },
    },
    include: { privateProfile: true },
  });
}
