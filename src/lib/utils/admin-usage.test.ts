import { describe, expect, it } from "vitest";
import { buildAdminUsageStats } from "./admin-usage";

describe("buildAdminUsageStats", () => {
  it("buckets Today, This Week, This Month, and This Year with prior-period comparisons", () => {
    // Wednesday Dec 2, 2026 18:00 local time
    const now = new Date(2026, 11, 2, 18, 0, 0);
    const stats = buildAdminUsageStats(
      {
        users: [
          { id: "u1", createdAt: new Date(2026, 11, 2, 16, 0, 0) },
          { id: "u2", createdAt: new Date(2026, 10, 30, 10, 0, 0) },
          { id: "u3", createdAt: new Date(2026, 4, 10, 10, 0, 0) },
        ],
        listings: [
          { sellerId: "u1", createdAt: new Date(2026, 11, 2, 17, 0, 0) },
        ],
        transactions: [
          {
            buyerId: "u2",
            sellerId: "u1",
            status: "COMPLETED",
            midmanFeeCentavos: 15000,
            completedAt: new Date(2026, 11, 2, 17, 35, 0),
            createdAt: new Date(2026, 11, 2, 17, 30, 0),
          },
          {
            buyerId: "u3",
            sellerId: "u2",
            status: "PENDING",
            midmanFeeCentavos: 20000,
            createdAt: new Date(2026, 5, 5, 10, 0, 0),
          },
        ],
        messages: [
          { senderId: "u1", createdAt: new Date(2026, 11, 2, 17, 45, 0) },
          { senderId: "u4", createdAt: new Date(2026, 11, 1, 12, 0, 0) },
          { senderId: "u2", createdAt: new Date(2026, 10, 25, 10, 0, 0) },
        ],
      },
      now,
    );

    expect(stats.TODAY.newUsers).toBe(1);
    expect(stats.TODAY.activeUsers).toBe(2);
    expect(stats.TODAY.previous.activeUsers).toBe(1);
    expect(stats.TODAY.previous.messagesSent).toBe(1);
    expect(stats.TODAY.midmanEarningsCentavos).toBe(15000);
    expect(stats.TODAY.series).toHaveLength(8);

    expect(stats.WEEK.newUsers).toBe(2);
    expect(stats.WEEK.activeUsers).toBe(3);
    expect(stats.WEEK.series).toHaveLength(7);

    expect(stats.MONTH.newUsers).toBe(1);
    expect(stats.MONTH.activeUsers).toBe(3);
    expect(stats.MONTH.series).toHaveLength(6);

    expect(stats.YEAR.newUsers).toBe(3);
    expect(stats.YEAR.activeUsers).toBe(4);
    expect(stats.YEAR.dealsStarted).toBe(2);
    expect(stats.YEAR.dealsCompleted).toBe(1);
    expect(stats.YEAR.series).toHaveLength(12);
  });
});
