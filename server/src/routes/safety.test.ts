import { describe, expect, it } from "vitest";
import { z } from "zod";

const reportSchema = z.object({
  targetHandle: z.string().min(3).max(24).optional(),
  loungeId: z.string().optional(),
  category: z.enum(["HARASSMENT", "INAPPROPRIATE", "FAKE_PROFILE", "ROMANTIC_PRESSURE", "OTHER"]),
  details: z.string().max(500).optional(),
  emergency: z.boolean().optional(),
});

describe("report categories", () => {
  it("accepts the five community safety categories", () => {
    for (const category of ["HARASSMENT", "INAPPROPRIATE", "FAKE_PROFILE", "ROMANTIC_PRESSURE", "OTHER"] as const) {
      expect(reportSchema.parse({ category, targetHandle: "megha.notes", emergency: true }).category).toBe(category);
    }
  });

  it("rejects dating-style categories that are not on the list", () => {
    expect(reportSchema.safeParse({ category: "SPAM" }).success).toBe(false);
  });
});
