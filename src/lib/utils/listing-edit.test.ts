import { describe, expect, it } from "vitest";
import { getListingEditWindow, LISTING_EDIT_WINDOW_MS } from "./listing-edit";

describe("getListingEditWindow", () => {
  it("allows editing ACTIVE or PAUSED listings within 30 minutes", () => {
    const created = new Date(1_000_000);
    const res = getListingEditWindow(created, "ACTIVE", 1_000_000 + 10 * 60_000);
    expect(res).toEqual({ canEdit: true, remainingMinutes: 20 });
  });

  it("blocks editing after 30 minutes expire", () => {
    const created = new Date(1_000_000);
    const res = getListingEditWindow(created, "ACTIVE", 1_000_000 + LISTING_EDIT_WINDOW_MS + 1);
    expect(res).toEqual({ canEdit: false, remainingMinutes: 0 });
  });

  it("blocks editing for SOLD, RESERVED, or REMOVED listings", () => {
    const created = new Date(1_000_000);
    expect(getListingEditWindow(created, "SOLD", 1_000_000 + 60_000).canEdit).toBe(false);
    expect(getListingEditWindow(created, "RESERVED", 1_000_000 + 60_000).canEdit).toBe(false);
    expect(getListingEditWindow(created, "REMOVED", 1_000_000 + 60_000).canEdit).toBe(false);
  });
});
