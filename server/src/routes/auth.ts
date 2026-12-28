import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { ensureUserFromIdentity } from "../auth/bootstrap.js";
import { hashPassword, verifyPassword } from "../auth/password.js";
import { signAuthToken } from "../auth/tokens.js";
import { toOwnUserDto } from "../dto/user.js";
import { getFirebaseAdmin } from "../auth/firebase.js";
import { verifyClerkSession } from "../auth/clerk.js";

export const authRouter = Router();

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  legalName: z.string().min(1).max(80).optional(),
});

authRouter.post("/register", async (req, res) => {
  if ((process.env.AUTH_MODE ?? "dev") !== "dev") {
    res.status(400).json({ error: "Use Firebase email sign-in in this environment." });
    return;
  }

  const parsed = credentialsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter a valid email and a password of at least 8 characters." });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.privateProfile.findUnique({ where: { email } });
  if (existing) {
    res.status(409).json({ error: "An account with this email already exists." });
    return;
  }

  const user = await ensureUserFromIdentity({
    firebaseUid: `dev:${email}`,
    email,
    legalName: parsed.data.legalName ?? null,
  });

  await prisma.privateProfile.update({
    where: { userId: user.id },
    data: { passwordHash: await hashPassword(parsed.data.password) },
  });

  const fresh = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    include: { privateProfile: true },
  });

  res.status(201).json({
    token: signAuthToken({ sub: fresh.id, uid: fresh.firebaseUid }),
    user: toOwnUserDto(fresh, fresh.privateProfile?.email ?? null),
  });
});

authRouter.post("/login", async (req, res) => {
  if ((process.env.AUTH_MODE ?? "dev") !== "dev") {
    res.status(400).json({ error: "Use Firebase email sign-in in this environment." });
    return;
  }

  const parsed = credentialsSchema.pick({ email: true, password: true }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter a valid email and password." });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const profile = await prisma.privateProfile.findUnique({
    where: { email },
    include: { user: true },
  });

  if (!profile?.passwordHash || !(await verifyPassword(parsed.data.password, profile.passwordHash))) {
    res.status(401).json({ error: "Email or password is incorrect." });
    return;
  }

  res.json({
    token: signAuthToken({ sub: profile.user.id, uid: profile.user.firebaseUid }),
    user: toOwnUserDto(profile.user, profile.email),
  });
});

authRouter.post("/session", async (req, res) => {
  const header = req.header("authorization");
  const bearer = header?.startsWith("Bearer ") ? header.slice(7) : null;
  const bodyToken = z.object({ idToken: z.string().min(10).optional() }).safeParse(req.body);
  const token = bearer ?? bodyToken.data?.idToken;

  if (!token) {
    res.status(401).json({ error: "Clerk session token is required." });
    return;
  }

  try {
    if ((process.env.AUTH_MODE ?? "clerk") === "firebase") {
      const decoded = await getFirebaseAdmin().auth().verifyIdToken(token);
      const user = await ensureUserFromIdentity({
        firebaseUid: decoded.uid,
        email: decoded.email ?? null,
        legalName: decoded.name ?? null,
      });
      res.json({ user: toOwnUserDto(user, user.privateProfile?.email ?? null) });
      return;
    }

    const identity = await verifyClerkSession(token);
    const user = await ensureUserFromIdentity({
      firebaseUid: identity.clerkUserId,
      email: identity.email,
      legalName: identity.legalName,
    });
    res.json({ user: toOwnUserDto(user, user.privateProfile?.email ?? null) });
  } catch {
    res.status(401).json({ error: "Clerk session could not be verified." });
  }
});
