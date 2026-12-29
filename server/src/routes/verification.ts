import { createHmac, timingSafeEqual } from "node:crypto";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { loadInstanceConfig } from "../config.js";
import { requireAuth, type AuthedRequest } from "../auth/middleware.js";

export const verificationRouter = Router();

verificationRouter.post("/verification/start", requireAuth, async (req, res) => {
  const userId = (req as AuthedRequest).userId;
  const apiKey = process.env.PERSONA_API_KEY;
  const templateId = process.env.PERSONA_TEMPLATE_ID;

  if (!apiKey || !templateId) {
    res.json({
      mode: "sandbox",
      message: "Persona keys are not set yet. Use the sandbox confirmation on this page.",
    });
    return;
  }

  const response = await fetch("https://withpersona.com/api/v1/inquiries", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Persona-Version": "2023-01-05",
    },
    body: JSON.stringify({
      data: {
        attributes: {
          "inquiry-template-id": templateId,
          "reference-id": userId,
        },
      },
    }),
  });

  if (!response.ok) {
    res.status(502).json({ error: "Could not start Persona verification." });
    return;
  }

  const payload = (await response.json()) as { data?: { id?: string } };
  const inquiryId = payload.data?.id;
  if (!inquiryId) {
    res.status(502).json({ error: "Persona did not return an inquiry." });
    return;
  }

  await prisma.user.update({
    where: { id: userId },
    data: { verificationStatus: "PENDING", personaInquiryId: inquiryId },
  });

  res.json({
    mode: "persona",
    inquiryId,
    flowUrl: `https://inquiry.withpersona.com/verify?inquiry-id=${inquiryId}`,
  });
});

verificationRouter.post("/verification/sandbox", requireAuth, async (req, res) => {
  if (process.env.PERSONA_API_KEY) {
    res.status(403).json({ error: "Sandbox verification is only available before Persona keys are added." });
    return;
  }
  const parsed = z.object({ city: z.string().min(2).max(40) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Choose your verified city." });
    return;
  }
  const instance = loadInstanceConfig();
  if (!instance.launchCities.includes(parsed.data.city)) {
    res.status(400).json({ error: "Choose a city from the launch list." });
    return;
  }

  const user = await prisma.user.update({
    where: { id: (req as AuthedRequest).userId },
    data: {
      verificationStatus: "VERIFIED",
      verifiedCity: parsed.data.city,
      city: parsed.data.city,
    },
  });
  res.json({ verificationStatus: user.verificationStatus, verified: true, city: user.city });
});

function signatureMatches(rawBody: Buffer, header: string | undefined, secret: string) {
  if (!header) return false;
  const digest = createHmac("sha256", secret).update(rawBody).digest("hex");
  const candidates = header.split(",").map((part) => part.trim().replace(/^v1=/, "").replace(/^sha256=/, ""));
  return candidates.some((candidate) => {
    try {
      const a = Buffer.from(candidate);
      const b = Buffer.from(digest);
      return a.length === b.length && timingSafeEqual(a, b);
    } catch {
      return false;
    }
  });
}

export async function personaWebhook(req: Request, res: Response) {
  const secret = process.env.PERSONA_WEBHOOK_SECRET;
  const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body ?? {}));

  if (!secret) {
    res.status(503).json({ error: "Persona webhook secret is not configured." });
    return;
  }
  if (!signatureMatches(rawBody, req.header("persona-signature") ?? req.header("Persona-Signature"), secret)) {
    res.status(401).json({ error: "Invalid Persona signature." });
    return;
  }

  const payload = JSON.parse(rawBody.toString("utf8")) as {
    data?: {
      attributes?: {
        name?: string;
        payload?: {
          data?: {
            id?: string;
            attributes?: {
              status?: string;
              "reference-id"?: string;
              fields?: { address_city?: { value?: string }; city?: { value?: string } };
            };
          };
        };
      };
    };
  };

  const inquiry = payload.data?.attributes?.payload?.data;
  const inquiryId = inquiry?.id;
  const referenceId = inquiry?.attributes?.["reference-id"];
  const status = inquiry?.attributes?.status;
  const city =
    inquiry?.attributes?.fields?.address_city?.value ?? inquiry?.attributes?.fields?.city?.value ?? null;

  const user = referenceId
    ? await prisma.user.findUnique({ where: { id: referenceId } })
    : inquiryId
      ? await prisma.user.findFirst({ where: { personaInquiryId: inquiryId } })
      : null;

  if (!user) {
    res.json({ ok: true });
    return;
  }

  let verificationStatus: "PENDING" | "VERIFIED" | "FAILED" = "PENDING";
  if (status === "approved" || status === "completed") verificationStatus = "VERIFIED";
  if (status === "declined" || status === "failed" || status === "expired") verificationStatus = "FAILED";

  await prisma.user.update({
    where: { id: user.id },
    data: {
      verificationStatus,
      personaInquiryId: inquiryId ?? user.personaInquiryId,
      verifiedCity: verificationStatus === "VERIFIED" ? city ?? user.verifiedCity ?? user.city : user.verifiedCity,
    },
  });

  res.json({ ok: true });
}
