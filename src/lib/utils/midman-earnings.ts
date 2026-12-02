import { formatPhpFromCentavos } from "@/lib/utils/currency";

export interface MidmanFeeRecord {
  transactionType: string;
  feeCentavos: number;
  midmanName?: string;
}

export interface MidmanEarningsBreakdown {
  directBuyCentavos: number;
  accountSwapCentavos: number;
  swapWithCashCentavos: number;
  otherCentavos: number;
  totalCentavos: number;
  platformDeductionCentavos: number;
  netRevenueCentavos: number;
  tradeCount: number;
}

export interface MidmanSummaryExportRow {
  displayName: string;
  username: string;
  completedCount: number;
  earningsCentavos: number;
}

export function computeMidmanEarningsBreakdown(records: MidmanFeeRecord[]): MidmanEarningsBreakdown {
  let directBuyCentavos = 0;
  let accountSwapCentavos = 0;
  let swapWithCashCentavos = 0;
  let otherCentavos = 0;

  for (const r of records) {
    const fee = Math.max(0, r.feeCentavos || 0);
    if (r.transactionType === "DIRECT_BUY") directBuyCentavos += fee;
    else if (r.transactionType === "ACCOUNT_SWAP") accountSwapCentavos += fee;
    else if (r.transactionType === "SWAP_WITH_CASH") swapWithCashCentavos += fee;
    else otherCentavos += fee;
  }

  const totalCentavos = directBuyCentavos + accountSwapCentavos + swapWithCashCentavos + otherCentavos;
  const platformDeductionCentavos = Math.round(totalCentavos * 0.1);
  const netRevenueCentavos = totalCentavos - platformDeductionCentavos;

  return {
    directBuyCentavos,
    accountSwapCentavos,
    swapWithCashCentavos,
    otherCentavos,
    totalCentavos,
    platformDeductionCentavos,
    netRevenueCentavos,
    tradeCount: records.length,
  };
}

function escapeCsvCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export interface MidmanEarningsCsvLabels {
  deductionLabel?: string;
  revenueLabel?: string;
}

export function buildMidmanEarningsCsv(
  breakdown: MidmanEarningsBreakdown,
  scopeLabel: string,
  perMidmanRows?: MidmanSummaryExportRow[],
  labels?: MidmanEarningsCsvLabels,
): string {
  const deductionLabel = labels?.deductionLabel ?? "Platform Deduction (10%)";
  const revenueLabel = labels?.revenueLabel ?? "Revenue";
  const rows: string[][] = [
    ["Report", scopeLabel],
    ["Generated At", new Date().toISOString()],
    [],
    ["Category", "Amount (PHP)"],
    ["Direct Buying Fee", formatPhpFromCentavos(breakdown.directBuyCentavos)],
    ["Swapping Fee", formatPhpFromCentavos(breakdown.accountSwapCentavos)],
    ["Swapping + Add Fee", formatPhpFromCentavos(breakdown.swapWithCashCentavos)],
    ...(breakdown.otherCentavos > 0
      ? [["Other Fees", formatPhpFromCentavos(breakdown.otherCentavos)]]
      : []),
    ["Total Earning", formatPhpFromCentavos(breakdown.totalCentavos)],
    [deductionLabel, formatPhpFromCentavos(breakdown.platformDeductionCentavos)],
    [revenueLabel, formatPhpFromCentavos(breakdown.netRevenueCentavos)],
  ];

  if (perMidmanRows && perMidmanRows.length > 0) {
    rows.push(
      [],
      ["Midman", "Username", "Completed Trades", "Total Earning", deductionLabel, revenueLabel],
    );
    for (const m of perMidmanRows) {
      const deduction = Math.round(m.earningsCentavos * 0.1);
      const revenue = m.earningsCentavos - deduction;
      rows.push([
        m.displayName,
        `@${m.username}`,
        String(m.completedCount),
        formatPhpFromCentavos(m.earningsCentavos),
        formatPhpFromCentavos(deduction),
        formatPhpFromCentavos(revenue),
      ]);
    }
  }

  return rows.map((cols) => cols.map(escapeCsvCell).join(",")).join("\n");
}
