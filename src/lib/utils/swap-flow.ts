import type { TransactionTypeValue } from "@/types/payment";
import type { SwapFlowState, SwapStep } from "@/types/transaction";

const VALID_STEPS = new Set<SwapStep>([
  "HOLD_VOTE",
  "MIDMAN_EMAIL",
  "T1_REBIND",
  "MIDMAN_HOLD",
  "T2_SURRENDER",
  "T1_CONFIRM",
  "T2_EMAIL",
  "MIDMAN_RELEASE",
  "T2_CONFIRM",
]);

export function createInitialSwapFlow(
  transactionType: TransactionTypeValue,
  buyerId: string,
  sellerId: string,
): SwapFlowState {
  // On Swap + Add Cash, Cash Receiver (sellerId) is always Trader 1 (held account) and Cash Adder (buyerId) is Trader 2
  if (transactionType === "SWAP_WITH_CASH") {
    return {
      kind: "SWAP_FLOW",
      step: "MIDMAN_EMAIL",
      holdVotes: {},
      trader1Id: sellerId,
      trader2Id: buyerId,
      midmanEmail: null,
      trader2Email: null,
    };
  }
  return {
    kind: "SWAP_FLOW",
    step: "HOLD_VOTE",
    holdVotes: {},
    trader1Id: null,
    trader2Id: null,
    midmanEmail: null,
    trader2Email: null,
  };
}

export function parseSwapFlowState(
  raw: string | null,
  transactionType: TransactionTypeValue,
  buyerId: string,
  sellerId: string,
): SwapFlowState {
  if (raw) {
    try {
      const p = JSON.parse(raw) as Partial<SwapFlowState>;
      if (p.kind === "SWAP_FLOW" && p.step && VALID_STEPS.has(p.step)) {
        const votes: Record<string, string> = {};
        if (p.holdVotes && typeof p.holdVotes === "object") {
          for (const [k, v] of Object.entries(p.holdVotes)) {
            if (typeof v === "string") votes[k] = v;
          }
        }
        return {
          kind: "SWAP_FLOW",
          step: p.step,
          holdVotes: votes,
          trader1Id: typeof p.trader1Id === "string" ? p.trader1Id : null,
          trader2Id: typeof p.trader2Id === "string" ? p.trader2Id : null,
          midmanEmail: typeof p.midmanEmail === "string" ? p.midmanEmail : null,
          trader2Email: typeof p.trader2Email === "string" ? p.trader2Email : null,
        };
      }
    } catch {
      // Fall back to default state when raw notes are not swap JSON
    }
  }
  return createInitialSwapFlow(transactionType, buyerId, sellerId);
}

export function serializeSwapFlowState(state: SwapFlowState): string {
  return JSON.stringify(state);
}

export function evaluateHoldVotes(
  votes: Record<string, string>,
  partyIds: [string, string],
): {
  votedCount: number;
  agreed: boolean;
  conflict: boolean;
  trader1Id: string | null;
  trader2Id: string | null;
} {
  const [a, b] = partyIds;
  const va = votes[a] ?? null;
  const vb = votes[b] ?? null;
  const votedCount = (va ? 1 : 0) + (vb ? 1 : 0);

  if (va && vb && va === vb && (va === a || va === b)) {
    return {
      votedCount: 2,
      agreed: true,
      conflict: false,
      trader1Id: va,
      trader2Id: va === a ? b : a,
    };
  }
  return {
    votedCount,
    agreed: false,
    conflict: Boolean(va && vb && va !== vb),
    trader1Id: null,
    trader2Id: null,
  };
}

export interface TransactionPartyOption {
  id: string;
  name: string;
  role: string | null;
}

export function getTransactionPartyOptions(room: {
  transactionType: TransactionTypeValue;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  fulfillmentNotes: string | null;
}): TransactionPartyOption[] {
  if (room.transactionType === "DIRECT_BUY") {
    return [
      { id: room.buyerId, name: room.buyerName, role: "Buyer" },
      { id: room.sellerId, name: room.sellerName, role: "Seller" },
    ];
  }
  const state = parseSwapFlowState(
    room.fulfillmentNotes,
    room.transactionType,
    room.buyerId,
    room.sellerId,
  );
  const roleFor = (userId: string): string | null => {
    if (state.trader1Id === userId) {
      return room.transactionType === "SWAP_WITH_CASH" ? "Trader 1 (Cash Receiver)" : "Trader 1";
    }
    if (state.trader2Id === userId) {
      return room.transactionType === "SWAP_WITH_CASH" ? "Trader 2 (Cash Adder)" : "Trader 2";
    }
    return null;
  };
  return [
    { id: room.buyerId, name: room.buyerName, role: roleFor(room.buyerId) },
    { id: room.sellerId, name: room.sellerName, role: roleFor(room.sellerId) },
  ];
}
