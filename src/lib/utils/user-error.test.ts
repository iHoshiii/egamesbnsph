import { describe, expect, it } from "vitest";
import { toUserErrorMessage } from "./user-error";

describe("toUserErrorMessage", () => {
  it("translates Prisma, DB, and network errors into plain English", () => {
    expect(toUserErrorMessage({ code: "P1001", message: "Can't reach database server" })).toBe(
      "The server is busy right now. Please wait a moment and try again.",
    );
    expect(toUserErrorMessage({ code: "P2002", message: "Unique constraint failed" })).toBe(
      "That entry already exists. Please use a different value.",
    );
    expect(toUserErrorMessage(new TypeError("Failed to fetch"))).toBe(
      "Connection issue. Please check your internet and try again.",
    );
    expect(toUserErrorMessage(new Error("Unexpected token '<', \"<html>502...\" is not valid JSON"))).toBe(
      "Connection issue. Please check your internet and try again.",
    );
  });

  it("translates Supabase auth and upload errors into friendly text", () => {
    expect(toUserErrorMessage(new Error("Invalid login credentials"))).toBe(
      "Incorrect email or password.",
    );
    expect(toUserErrorMessage(new Error("JWT expired"))).toBe(
      "Your session expired. Please sign in again.",
    );
    expect(toUserErrorMessage(new Error("Body exceeded 1 MB limit"))).toBe(
      "The file is too large. Please upload a smaller image or video.",
    );
  });

  it("hides raw SQL or Prisma stack traces while preserving clean domain messages", () => {
    expect(
      toUserErrorMessage(
        new Error("Invalid `prisma.transaction.update()` invocation:\nUnknown argument"),
        "Could not update transaction.",
      ),
    ).toBe("Could not update transaction.");
    expect(
      toUserErrorMessage(new Error("Only the assigned midman can verify payments.")),
    ).toBe("Only the assigned midman can verify payments.");
  });
});
