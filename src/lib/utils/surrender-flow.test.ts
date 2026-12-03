import { describe, expect, it } from "vitest";
import {
  buildTagalogPledgeScript,
  detectLocationWarning,
  evaluateSurrenderVotes,
} from "./surrender-flow";
import { submitSurrenderSchema } from "@/lib/validations/surrender";

describe("surrender flow helpers and validation", () => {
  const txId = "11111111-1111-4111-8111-111111111101";

  it("evaluates Direct Buy and Swap surrender votes", () => {
    const agreedDirect = evaluateSurrenderVotes({ b1: "SELLER", s1: "SELLER" }, "b1", "s1", "DIRECT_BUY");
    expect(agreedDirect.agreed).toBe(true);
    expect(agreedDirect.requiredUserIds).toEqual(["s1"]);

    const agreedBoth = evaluateSurrenderVotes({ b1: "BOTH", s1: "BOTH" }, "b1", "s1", "ACCOUNT_SWAP");
    expect(agreedBoth.agreed).toBe(true);
    expect(agreedBoth.requiredUserIds).toEqual(["b1", "s1"]);

    const conflict = evaluateSurrenderVotes({ b1: "BOTH", s1: "NONE" }, "b1", "s1", "ACCOUNT_SWAP");
    expect(conflict.agreed).toBe(false);
    expect(conflict.conflict).toBe(true);
  });

  it("builds Tagalog pledge script and flags location anomalies", () => {
    const script = buildTagalogPledgeScript("Juan Dela Cruz", "Dec 2, 2026");
    expect(script).toContain("Ako si Juan Dela Cruz");
    expect(script).toContain("ngayong Dec 2, 2026");

    expect(
      detectLocationWarning({ lat: 37.77, lng: -122.41, timezone: "Asia/Manila" }),
    ).toContain("outside the Philippines");
    expect(
      detectLocationWarning({ lat: 14.5995, lng: 120.9842, accuracyM: 25, timezone: "Asia/Manila" }),
    ).toBeNull();
  });

  it("validates 2 distinct Facebook relative links and safe paths", () => {
    const base = {
      transactionId: txId,
      fullName: "Juan Dela Cruz",
      idFrontPath: "u1/front.jpg",
      idBackPath: "u1/back.jpg",
      selfieWithIdPath: "u1/selfie.jpg",
      locationLat: 14.5995,
      locationLng: 120.9842,
      relative1FbUrl: "https://www.facebook.com/relative.one",
      relative1ConvoPath: "u1/rel1.jpg",
      relative2FbUrl: "https://www.facebook.com/relative.two",
      relative2ConvoPath: "u1/rel2.jpg",
      pledgeVideoPath: "u1/video.mp4",
    };
    expect(submitSurrenderSchema.safeParse(base).success).toBe(true);
    expect(
      submitSurrenderSchema.safeParse({ ...base, relative2FbUrl: base.relative1FbUrl }).success,
    ).toBe(false);
    expect(
      submitSurrenderSchema.safeParse({ ...base, relative1FbUrl: "https://example.com/nope" }).success,
    ).toBe(false);
  });
});
