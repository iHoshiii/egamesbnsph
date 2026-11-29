import { describe, expect, it } from "vitest";
import { evaluateFeeVotes, evaluateRoleVotes } from "./setup-votes";

describe("transaction setup 2/2 consensus voting", () => {
  const parties: [string, string] = ["user-a", "user-b"];

  it("requires 2/2 distinct role votes and flags conflicts", () => {
    expect(evaluateRoleVotes({}, parties).agreed).toBe(false);
    expect(evaluateRoleVotes({ "user-a": "BUYER" }, parties)).toMatchObject({
      votedCount: 1,
      agreed: false,
      conflict: false,
    });
    expect(evaluateRoleVotes({ "user-a": "BUYER", "user-b": "BUYER" }, parties)).toMatchObject({
      votedCount: 2,
      agreed: false,
      conflict: true,
    });
    expect(evaluateRoleVotes({ "user-a": "SELLER", "user-b": "BUYER" }, parties)).toEqual({
      votedCount: 2,
      agreed: true,
      conflict: false,
      buyerId: "user-b",
      sellerId: "user-a",
    });
  });

  it("requires 2/2 matching fee payer votes and maps seller fee modes", () => {
    expect(evaluateFeeVotes({ "user-a": "BUYER" }, parties)).toMatchObject({
      votedCount: 1,
      agreed: false,
      conflict: false,
    });
    expect(evaluateFeeVotes({ "user-a": "BUYER", "user-b": "SELLER_DEDUCT" }, parties)).toMatchObject({
      votedCount: 2,
      agreed: false,
      conflict: true,
    });
    expect(evaluateFeeVotes({ "user-a": "SELLER_DEDUCT", "user-b": "SELLER_DEDUCT" }, parties)).toMatchObject({
      votedCount: 2,
      agreed: true,
      conflict: false,
      feePayer: "SELLER",
      sellerFeeMode: "DEDUCT_FROM_PAYMENT",
    });
    expect(evaluateFeeVotes({ "user-a": "SELLER_PAY_DIRECT", "user-b": "SELLER_PAY_DIRECT" }, parties)).toMatchObject({
      agreed: true,
      feePayer: "SELLER",
      sellerFeeMode: "PAY_DIRECT",
    });
  });
});
