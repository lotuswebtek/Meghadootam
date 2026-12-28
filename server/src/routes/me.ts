import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { loadInstanceConfig } from "../config.js";
import { requireAuth, type AuthedRequest } from "../auth/middleware.js";
import { toOwnUserDto, toPublicUserDto } from "../dto/user.js";

export const meRouter = Router();
export const usersRouter = Router();

const patchSchema = z.object({
  displayHandle: z
    .string()
    .min(3)
    .max(24)
    .regex(/^[a-z0-9._]+$/, "Use lowercase letters, numbers, dots, or underscores.")
    .optional(),
  gender: z.enum(["MAN", "WOMAN"]).optional(),
  city: z.string().min(2).max(40).optional(),
  neighborhood: z.string().max(60).nullable().optional(),
  avatarId: z.string().max(32).optional(),
  interestTags: z.array(z.string()).max(12).optional(),
});

meRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: (req as AuthedRequest).userId },
    include: { privateProfile: true },
  });
  if (!user) {
    res.status(404).json({ error: "Account not found." });
    return;
  }
  res.json(toOwnUserDto(user, user.privateProfile?.email ?? null));
});

meRouter.patch("/me", requireAuth, async (req, res) => {
  const parsed = patchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid profile update." });
    return;
  }

  const instance = loadInstanceConfig();
  if (parsed.data.city && !instance.launchCities.includes(parsed.data.city)) {
    res.status(400).json({ error: "Choose a city from the launch list." });
    return;
  }
  if (parsed.data.interestTags?.some((tag) => !instance.interestTags.includes(tag))) {
    res.status(400).json({ error: "Choose interest tags from the Meghadootam list." });
    return;
  }

  if (parsed.data.displayHandle) {
    const taken = await prisma.user.findUnique({ where: { displayHandle: parsed.data.displayHandle } });
    if (taken && taken.id !== (req as AuthedRequest).userId) {
      res.status(409).json({ error: "That handle is already taken." });
      return;
    }
  }

  const current = await prisma.user.findUniqueOrThrow({ where: { id: (req as AuthedRequest).userId } });
  const next = {
    displayHandle: parsed.data.displayHandle ?? current.displayHandle,
    gender: parsed.data.gender ?? current.gender,
    city: parsed.data.city ?? current.city,
    neighborhood: parsed.data.neighborhood === undefined ? current.neighborhood : parsed.data.neighborhood,
    avatarId: parsed.data.avatarId ?? current.avatarId,
    interestTags: parsed.data.interestTags ?? current.interestTags,
  };

  const onboardingComplete = Boolean(
    next.displayHandle && next.gender && next.city && next.avatarId && next.interestTags.length > 0,
  );

  const user = await prisma.user.update({
    where: { id: current.id },
    data: { ...next, onboardingComplete },
    include: { privateProfile: true },
  });

  res.json(toOwnUserDto(user, user.privateProfile?.email ?? null));
});

usersRouter.get("/users/:handle", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { displayHandle: req.params.handle } });
  if (!user) {
    res.status(404).json({ error: "Member not found." });
    return;
  }
  res.json(toPublicUserDto(user));
});

meRouter.get("/config", (_req, res) => {
  res.json(loadInstanceConfig());
});
