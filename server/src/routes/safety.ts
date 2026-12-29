import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { requireAdmin, requireAuth, type AuthedRequest } from "../auth/middleware.js";
import { endConnectionsBetween } from "../privacy/blocks.js";

export const safetyRouter = Router();

const reportSchema = z.object({
  targetHandle: z.string().min(3).max(24).optional(),
  loungeId: z.string().optional(),
  category: z.enum(["HARASSMENT", "INAPPROPRIATE", "FAKE_PROFILE", "ROMANTIC_PRESSURE", "OTHER"]),
  details: z.string().max(500).optional(),
  emergency: z.boolean().optional(),
});

async function blockUser(blockerId: string, blockedId: string, res: import("express").Response) {
  if (blockerId === blockedId) {
    res.status(400).json({ error: "You cannot block yourself." });
    return;
  }
  const target = await prisma.user.findUnique({ where: { id: blockedId } });
  if (!target) {
    res.status(404).json({ error: "Member not found." });
    return;
  }
  await prisma.block.upsert({
    where: { blockerId_blockedId: { blockerId, blockedId } },
    update: {},
    create: { blockerId, blockedId },
  });
  await endConnectionsBetween(blockerId, blockedId);
  res.status(201).json({ ok: true });
}

safetyRouter.post("/blocks/handle/:handle", requireAuth, async (req, res) => {
  const target = await prisma.user.findUnique({ where: { displayHandle: req.params.handle.toLowerCase() } });
  if (!target) {
    res.status(404).json({ error: "Member not found." });
    return;
  }
  await blockUser((req as AuthedRequest).userId, target.id, res);
});

safetyRouter.post("/blocks/:userId", requireAuth, async (req, res) => {
  await blockUser((req as AuthedRequest).userId, req.params.userId, res);
});

safetyRouter.get("/blocks", requireAuth, async (req, res) => {
  const rows = await prisma.block.findMany({
    where: { blockerId: (req as AuthedRequest).userId },
    include: { blocked: true },
  });
  res.json(rows.map((row) => ({ handle: row.blocked.displayHandle, userId: row.blockedId })));
});

safetyRouter.post("/reports", requireAuth, async (req, res) => {
  const parsed = reportSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Choose a report category." });
    return;
  }

  const reporterId = (req as AuthedRequest).userId;
  let targetUserId: string | null = null;
  if (parsed.data.targetHandle) {
    const target = await prisma.user.findUnique({
      where: { displayHandle: parsed.data.targetHandle.toLowerCase() },
    });
    if (!target) {
      res.status(404).json({ error: "Member not found." });
      return;
    }
    targetUserId = target.id;
  }

  const report = await prisma.report.create({
    data: {
      reporterId,
      targetUserId,
      loungeId: parsed.data.loungeId ?? null,
      category: parsed.data.category,
      details: parsed.data.details ?? null,
      emergency: parsed.data.emergency ?? false,
    },
  });

  if (parsed.data.emergency && targetUserId) {
    await prisma.block.upsert({
      where: { blockerId_blockedId: { blockerId: reporterId, blockedId: targetUserId } },
      update: {},
      create: { blockerId: reporterId, blockedId: targetUserId },
    });
    await endConnectionsBetween(reporterId, targetUserId);
  }

  res.status(201).json({ id: report.id, status: report.status });
});

safetyRouter.get("/admin/reports", requireAdmin, async (_req, res) => {
  const reports = await prisma.report.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      reporter: true,
      targetUser: true,
    },
  });
  res.json(
    reports.map((report) => ({
      id: report.id,
      category: report.category,
      details: report.details,
      emergency: report.emergency,
      status: report.status,
      createdAt: report.createdAt,
      reporterHandle: report.reporter.displayHandle,
      targetHandle: report.targetUser?.displayHandle ?? null,
      loungeId: report.loungeId,
    })),
  );
});

safetyRouter.post("/admin/users/:id/suspend", requireAdmin, async (req, res) => {
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { suspendedAt: new Date() },
  });
  res.json({ ok: true, handle: user.displayHandle });
});

safetyRouter.post("/admin/handles/:handle/suspend", requireAdmin, async (req, res) => {
  const existing = await prisma.user.findUnique({ where: { displayHandle: req.params.handle.toLowerCase() } });
  if (!existing) {
    res.status(404).json({ error: "Member not found." });
    return;
  }
  const user = await prisma.user.update({
    where: { id: existing.id },
    data: { suspendedAt: new Date() },
  });
  res.json({ ok: true, handle: user.displayHandle });
});
