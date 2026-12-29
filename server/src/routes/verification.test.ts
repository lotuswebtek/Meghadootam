import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { signatureMatches } from "../privacy/personaSignature.js";

describe("Persona webhook signatures", () => {
  it("accepts a matching t/v1 signature", () => {
    const secret = "wbhsec_test";
    const body = Buffer.from('{"data":{"id":"evt_1"}}');
    const timestamp = "1764686826";
    const digest = createHmac("sha256", secret).update(`${timestamp}.${body.toString("utf8")}`).digest("hex");
    expect(signatureMatches(body, `t=${timestamp},v1=${digest}`, secret)).toBe(true);
  });

  it("accepts either signature while a secret is rotating", () => {
    const secret = "wbhsec_new";
    const body = Buffer.from("{}");
    const timestamp = "1764686826";
    const digest = createHmac("sha256", secret).update(`${timestamp}.${body.toString("utf8")}`).digest("hex");
    expect(signatureMatches(body, `t=${timestamp},v1=deadbeef t=${timestamp},v1=${digest}`, secret)).toBe(true);
  });

  it("rejects a tampered body", () => {
    const secret = "wbhsec_test";
    const body = Buffer.from('{"ok":true}');
    const timestamp = "1764686826";
    const digest = createHmac("sha256", secret).update(`${timestamp}.${body.toString("utf8")}`).digest("hex");
    expect(signatureMatches(Buffer.from('{"ok":false}'), `t=${timestamp},v1=${digest}`, secret)).toBe(false);
  });
});
