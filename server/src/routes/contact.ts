import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";

export const contactRouter = Router();

const contactSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().max(120),
  message: z.string().min(8).max(1000),
});

contactRouter.post("/contact", async (req, res) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Add your name, a valid email, and a short message." });
    return;
  }

  await prisma.contactInquiry.create({
    data: {
      name: parsed.data.name.trim(),
      email: parsed.data.email.trim().toLowerCase(),
      message: parsed.data.message.trim(),
    },
  });

  res.status(201).json({ ok: true });
});
