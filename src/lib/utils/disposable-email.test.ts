import { describe, expect, it } from "vitest";
import { isDisposableEmail } from "./disposable-email";

describe("isDisposableEmail", () => {
  it("blocks known disposable domains and subdomains", () => {
    expect(isDisposableEmail("bot@mailinator.com")).toBe(true);
    expect(isDisposableEmail("BOT@YOPMAIL.COM")).toBe(true);
    expect(isDisposableEmail("spam@sub.guerrillamail.com")).toBe(true);
    expect(isDisposableEmail("temp@10minutemail.com")).toBe(true);
  });

  it("allows normal email providers", () => {
    expect(isDisposableEmail("juan@gmail.com")).toBe(false);
    expect(isDisposableEmail("user@yahoo.com")).toBe(false);
    expect(isDisposableEmail("admin@egamesbnsph.com")).toBe(false);
    expect(isDisposableEmail("not-an-email")).toBe(false);
  });
});
