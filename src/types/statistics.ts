export type StatsPeriod = "7D" | "30D" | "90D" | "ALL";

export type StatsEntryType = "SALE" | "EXPENSE" | "MIDMAN_FEE";

export interface StatsLedgerEntry {
  id: string;
  transactionId: string;
  type: StatsEntryType;
  title: string;
  game: string;
  counterparty: string;
  amountCentavos: number;
  date: string;
}

export interface StatsChartPoint {
  label: string;
  selling: number;
  expenses: number;
  midman: number;
}

export interface StatsSummary {
  sellingCentavos: number;
  sellingCount: number;
  expensesCentavos: number;
  expensesCount: number;
  midmanCentavos: number;
  midmanCount: number;
  netCentavos: number;
}

export interface UserStatisticsData {
  showMidmanRevenue: boolean;
  generatedAtMs: number;
  entries: StatsLedgerEntry[];
}
