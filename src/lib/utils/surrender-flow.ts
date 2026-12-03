import type { TransactionTypeValue } from "@/types/payment";
import type { SurrenderVoteChoice } from "@/types/surrender";

const VALID_CHOICES = new Set<SurrenderVoteChoice>(["NONE", "BUYER", "SELLER", "BOTH"]);

export function parseSurrenderVotes(raw: unknown): Record<string, SurrenderVoteChoice> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, SurrenderVoteChoice> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === "string" && VALID_CHOICES.has(v as SurrenderVoteChoice)) {
      out[k] = v as SurrenderVoteChoice;
    }
  }
  return out;
}

export function evaluateSurrenderVotes(
  votes: Record<string, SurrenderVoteChoice>,
  buyerId: string,
  sellerId: string,
  transactionType: TransactionTypeValue,
): {
  votedCount: number;
  agreed: boolean;
  conflict: boolean;
  choice: SurrenderVoteChoice | null;
  requiredUserIds: string[];
} {
  const vb = votes[buyerId] ?? null;
  const vs = votes[sellerId] ?? null;
  const votedCount = (vb ? 1 : 0) + (vs ? 1 : 0);

  if (vb && vs && vb === vs) {
    if (transactionType === "DIRECT_BUY" && vb !== "SELLER" && vb !== "NONE") {
      return { votedCount, agreed: false, conflict: true, choice: null, requiredUserIds: [] };
    }
    const requiredUserIds =
      vb === "NONE"
        ? []
        : vb === "BUYER"
          ? [buyerId]
          : vb === "SELLER"
            ? [sellerId]
            : [buyerId, sellerId];
    return { votedCount: 2, agreed: true, conflict: false, choice: vb, requiredUserIds };
  }

  return {
    votedCount,
    agreed: false,
    conflict: Boolean(vb && vs && vb !== vs),
    choice: null,
    requiredUserIds: [],
  };
}

export function buildTagalogPledgeScript(fullName: string, dateText: string): string {
  const name = fullName.trim() || "(Buong Pangalan)";
  const date = dateText.trim() || "(Petsa Ngayon)";
  return `Ako si ${name}, ngayong ${date}. Kusang-loob akong magre-refund kung may mangyari sa account, at kung hindi ako tumupad, pumapayag akong gamitin ng midman at admin ang impormasyong ito para sa report at social media post.`;
}

export function detectLocationWarning(input: {
  lat: number;
  lng: number;
  accuracyM?: number | null;
  timezone?: string | null;
  proxyHeader?: string | null;
}): string | null {
  const flags: string[] = [];
  if (input.proxyHeader) {
    flags.push("Proxy or VPN header detected");
  }
  if (typeof input.accuracyM === "number" && input.accuracyM > 5000) {
    flags.push(`Low GPS accuracy (${Math.round(input.accuracyM)}m)`);
  }
  // Sanity-check GPS longitude against reported browser timezone when available
  if (input.timezone === "Asia/Manila" && (input.lat < 4 || input.lat > 22 || input.lng < 115 || input.lng > 128)) {
    flags.push("GPS coordinates are outside the Philippines while timezone is Asia/Manila");
  }
  return flags.length > 0 ? flags.join(". ") : null;
}

export function isSurrenderBlockingProgress(stage: string | undefined | null): boolean {
  return stage !== "SKIPPED" && stage !== "APPROVED";
}
