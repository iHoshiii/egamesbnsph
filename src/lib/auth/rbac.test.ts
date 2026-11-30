import { describe, expect, it } from "vitest";
import {
  canAccessTransaction,
  canResolveDispute,
  hasRole,
  isAdmin,
  isVerifiedMidman,
  type RoleSubject,
} from "./rbac";

const buyerUser: RoleSubject = { id: "u-buyer", roles: ["USER"] };
const sellerUser: RoleSubject = { id: "u-seller", roles: ["USER"] };
const pendingMidman: RoleSubject = { id: "u-mid-p", roles: ["USER", "MIDMAN"], midmanStatus: "PENDING" };
const verifiedMidman: RoleSubject = { id: "u-mid", roles: ["USER", "MIDMAN"], midmanStatus: "VERIFIED" };
const admin: RoleSubject = { id: "u-admin", roles: ["USER", "ADMIN"] };
const outsider: RoleSubject = { id: "u-other", roles: ["USER"] };

describe("RBAC role helpers", () => {
  it("checks individual roles accurately", () => {
    expect(hasRole(buyerUser, "USER")).toBe(true);
    expect(hasRole(buyerUser, "ADMIN")).toBe(false);
    expect(hasRole(null, "USER")).toBe(false);
  });

  it("restricts verified midman capability to VERIFIED status", () => {
    expect(isVerifiedMidman(pendingMidman)).toBe(false);
    expect(isVerifiedMidman(verifiedMidman)).toBe(true);
    expect(isVerifiedMidman(buyerUser)).toBe(false);
  });

  it("restricts admin and dispute resolution to ADMIN role", () => {
    expect(isAdmin(admin)).toBe(true);
    expect(isAdmin(verifiedMidman)).toBe(false);
    expect(canResolveDispute(admin)).toBe(true);
    expect(canResolveDispute(sellerUser)).toBe(false);
    expect(canResolveDispute(verifiedMidman)).toBe(false);
  });

  it("enforces transaction participant and admin access boundaries", () => {
    const tx = { buyerId: buyerUser.id, sellerId: sellerUser.id, midmanId: verifiedMidman.id };
    expect(canAccessTransaction(buyerUser.id, tx, buyerUser)).toBe(true);
    expect(canAccessTransaction(sellerUser.id, tx, sellerUser)).toBe(true);
    expect(canAccessTransaction(verifiedMidman.id, tx, verifiedMidman)).toBe(true);
    expect(canAccessTransaction(admin.id, tx, admin)).toBe(true);
    expect(canAccessTransaction(outsider.id, tx, outsider)).toBe(false);
  });
});
