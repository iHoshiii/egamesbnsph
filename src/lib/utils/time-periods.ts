export type TimePeriod = "TODAY" | "WEEK" | "MONTH" | "YEAR";

export interface TimePeriodOption {
  id: TimePeriod;
  label: string;
  subtitle: string;
  compareLabel: string;
}

export const TIME_PERIOD_OPTIONS: TimePeriodOption[] = [
  { id: "TODAY", label: "Today", subtitle: "Today", compareLabel: "vs yesterday" },
  { id: "WEEK", label: "This Week", subtitle: "This week", compareLabel: "vs last week" },
  { id: "MONTH", label: "This Month", subtitle: "This month", compareLabel: "vs last month" },
  { id: "YEAR", label: "This Year", subtitle: "This year", compareLabel: "vs last year" },
];

export interface TimeBucketSpec {
  label: string;
  startMs: number;
  endMs: number;
}

export interface TimePeriodWindow {
  startMs: number;
  endMs: number;
  prevStartMs: number;
  prevEndMs: number;
  buckets: TimeBucketSpec[];
}

function formatHourLabel(hour: number): string {
  if (hour === 0) return "12am";
  if (hour === 12) return "12pm";
  return hour < 12 ? `${hour}am` : `${hour - 12}pm`;
}

export function buildTimePeriodWindow(period: TimePeriod, now = new Date()): TimePeriodWindow {
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();

  if (period === "TODAY") {
    const startMs = new Date(y, m, d, 0, 0, 0, 0).getTime();
    const endMs = new Date(y, m, d + 1, 0, 0, 0, 0).getTime();
    const prevStartMs = new Date(y, m, d - 1, 0, 0, 0, 0).getTime();
    const step = 3 * 60 * 60 * 1000;
    const buckets = Array.from({ length: 8 }, (_, idx) => ({
      label: formatHourLabel(idx * 3),
      startMs: startMs + idx * step,
      endMs: startMs + (idx + 1) * step,
    }));
    return { startMs, endMs, prevStartMs, prevEndMs: startMs, buckets };
  }

  if (period === "WEEK") {
    const monOffset = (now.getDay() + 6) % 7;
    const startMs = new Date(y, m, d - monOffset, 0, 0, 0, 0).getTime();
    const endMs = new Date(y, m, d - monOffset + 7, 0, 0, 0, 0).getTime();
    const prevStartMs = new Date(y, m, d - monOffset - 7, 0, 0, 0, 0).getTime();
    const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const buckets = dayLabels.map((label, idx) => ({
      label,
      startMs: new Date(y, m, d - monOffset + idx, 0, 0, 0, 0).getTime(),
      endMs: new Date(y, m, d - monOffset + idx + 1, 0, 0, 0, 0).getTime(),
    }));
    return { startMs, endMs, prevStartMs, prevEndMs: startMs, buckets };
  }

  if (period === "MONTH") {
    const startMs = new Date(y, m, 1, 0, 0, 0, 0).getTime();
    const endMs = new Date(y, m + 1, 1, 0, 0, 0, 0).getTime();
    const prevStartMs = new Date(y, m - 1, 1, 0, 0, 0, 0).getTime();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const starts = [1, 6, 11, 16, 21, 26];
    const buckets = starts.map((dayStart, idx) => {
      const nextDay = idx === starts.length - 1 ? daysInMonth + 1 : starts[idx + 1];
      const bStart = new Date(y, m, dayStart, 0, 0, 0, 0);
      const bEnd = new Date(y, m, nextDay, 0, 0, 0, 0);
      const label = bStart.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      return { label, startMs: bStart.getTime(), endMs: bEnd.getTime() };
    });
    return { startMs, endMs, prevStartMs, prevEndMs: startMs, buckets };
  }

  const startMs = new Date(y, 0, 1, 0, 0, 0, 0).getTime();
  const endMs = new Date(y + 1, 0, 1, 0, 0, 0, 0).getTime();
  const prevStartMs = new Date(y - 1, 0, 1, 0, 0, 0, 0).getTime();
  const buckets = Array.from({ length: 12 }, (_, idx) => {
    const bStart = new Date(y, idx, 1, 0, 0, 0, 0);
    const bEnd = new Date(y, idx + 1, 1, 0, 0, 0, 0);
    const label = bStart.toLocaleDateString("en-US", { month: "short" });
    return { label, startMs: bStart.getTime(), endMs: bEnd.getTime() };
  });
  return { startMs, endMs, prevStartMs, prevEndMs: startMs, buckets };
}
