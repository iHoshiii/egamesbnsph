import { describe, expect, it } from "vitest";
import {
  createInitialSwapFlow,
  evaluateHoldVotes,
  parseSwapFlowState,
  serializeSwapFlowState,
} from "./swap-flow";

describe("swap-flow state helpers", () => {
  it("starts Account Swap at HOLD_VOTE and Swap + Add Cash at MIDMAN_EMAIL with Cash Receiver as Trader 1", () => {
    const swap = createInitialSwapFlow("ACCOUNT_SWAP", "buyer-1", "seller-1");
    expect(swap.step).toBe("HOLD_VOTE");
    expect(swap.trader1Id).toBeNull();
    expect(swap.trader2Id).toBeNull();

    const swapCash = createInitialSwapFlow("SWAP_WITH_CASH", "buyer-1", "seller-1");
    expect(swapCash.step).toBe("MIDMAN_EMAIL");
    expect(swapCash.trader1Id).toBe("seller-1");
    expect(swapCash.trader2Id).toBe("buyer-1");
  });

  it("round-trips serialized swap flow state and falls back cleanly on null", () => {
    const state = {
      ...createInitialSwapFlow("ACCOUNT_SWAP", "u1", "u2"),
      step: "T1_REBIND" as const,
      trader1Id: "u1",
      trader2Id: "u2",
      midmanEmail: "mm@example.com",
    };
    const parsed = parseSwapFlowState(serializeSwapFlowState(state), "ACCOUNT_SWAP", "u1", "u2");
    expect(parsed).toEqual(state);

    const fallback = parseSwapFlowState(null, "SWAP_WITH_CASH", "u1", "u2");
    expect(fallback.step).toBe("MIDMAN_EMAIL");
    expect(fallback.trader1Id).toBe("u2");
  });

  it("evaluates hold votes for agreement and conflict", () => {
    const conflict = evaluateHoldVotes({ u1: "u1", u2: "u2" }, ["u1", "u2"]);
    expect(conflict.agreed).toBe(false);
    expect(conflict.conflict).toBe(true);
    expect(conflict.votedCount).toBe(2);

    const agreed = evaluateHoldVotes({ u1: "u2", u2: "u2" }, ["u1", "u2"]);
    expect(agreed.agreed).toBe(true);
    expect(agreed.conflict).toBe(false);
    expect(agreed.trader1Id).toBe("u2");
    expect(agreed.trader2Id).toBe("u1");
  });
});
