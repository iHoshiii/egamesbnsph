import type { FeePayerValue, SellerFeeModeValue } from "./midman-fee";

export type SetupStageValue =
  | "WAITING_MIDMAN"
  | "ACKNOWLEDGE_FLOW"
  | "ROLE_VOTE"
  | "FEE_PAYER_VOTE"
  | "READY_TO_PROCEED"
  | "STARTED";

export type RoleVoteChoice = "BUYER" | "SELLER";
export type FeeVoteChoice = "BUYER" | "SELLER_PAY_DIRECT" | "SELLER_DEDUCT";

export function parseRoleVotes(raw: unknown): Record<string, RoleVoteChoice> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, RoleVoteChoice> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v === "BUYER" || v === "SELLER") out[k] = v;
  }
  return out;
}

export function parseFeeVotes(raw: unknown): Record<string, FeeVoteChoice> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, FeeVoteChoice> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v === "BUYER" || v === "SELLER_PAY_DIRECT" || v === "SELLER_DEDUCT") {
      out[k] = v;
    }
  }
  return out;
}

export function evaluateRoleVotes(
  votes: Record<string, RoleVoteChoice>,
  partyIds: [string, string],
) {
  const [a, b] = partyIds;
  const va = votes[a] ?? null;
  const vb = votes[b] ?? null;
  const votedCount = (va ? 1 : 0) + (vb ? 1 : 0);

  if (va && vb && va !== vb) {
    return {
      votedCount: 2,
      agreed: true,
      conflict: false,
      buyerId: va === "BUYER" ? a : b,
      sellerId: va === "SELLER" ? a : b,
    };
  }

  return {
    votedCount,
    agreed: false,
    conflict: Boolean(va && vb && va === vb),
    buyerId: null,
    sellerId: null,
  };
}

export function evaluateFeeVotes(
  votes: Record<string, FeeVoteChoice>,
  partyIds: [string, string],
): {
  votedCount: number;
  agreed: boolean;
  conflict: boolean;
  choice: FeeVoteChoice | null;
  feePayer: FeePayerValue | null;
  sellerFeeMode: SellerFeeModeValue | null;
} {
  const [a, b] = partyIds;
  const va = votes[a] ?? null;
  const vb = votes[b] ?? null;
  const votedCount = (va ? 1 : 0) + (vb ? 1 : 0);

  if (va && vb && va === vb) {
    const feePayer: FeePayerValue = va === "BUYER" ? "BUYER" : "SELLER";
    const sellerFeeMode: SellerFeeModeValue | null =
      va === "SELLER_PAY_DIRECT"
        ? "PAY_DIRECT"
        : va === "SELLER_DEDUCT"
          ? "DEDUCT_FROM_PAYMENT"
          : null;
    return { votedCount: 2, agreed: true, conflict: false, choice: va, feePayer, sellerFeeMode };
  }

  return {
    votedCount,
    agreed: false,
    conflict: Boolean(va && vb && va !== vb),
    choice: null,
    feePayer: null,
    sellerFeeMode: null,
  };
}
