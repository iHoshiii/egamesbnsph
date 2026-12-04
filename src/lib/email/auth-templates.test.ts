import { describe, expect, it } from "vitest";
import { buildConfirmSignupEmail, buildResetPasswordEmail } from "./auth-templates";
import { resetPasswordSchema } from "@/lib/validations/auth";

describe("auth email templates", () => {
  it("builds confirmation email with escaped name and link", () => {
    const mail = buildConfirmSignupEmail({
      displayName: "<script>Juan</script>",
      confirmUrl: "https://egamesbnsph.com/auth/confirm?token_hash=abc&type=signup",
    });
    expect(mail.subject).toContain("egamesbnsph");
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("&lt;script&gt;Juan&lt;/script&gt;");
    expect(mail.html).toContain("https://egamesbnsph.com/auth/confirm?token_hash=abc&amp;type=signup");
    expect(mail.text).toContain("https://egamesbnsph.com/auth/confirm?token_hash=abc&type=signup");
  });

  it("builds password reset email with reset url", () => {
    const mail = buildResetPasswordEmail({
      resetUrl: "https://egamesbnsph.com/auth/confirm?token_hash=xyz&type=recovery",
    });
    expect(mail.subject).toContain("Reset");
    expect(mail.html).toContain("Reset Password");
    expect(mail.text).toContain("token_hash=xyz");
  });
});

describe("resetPasswordSchema", () => {
  it("requires matching passwords with letter and number", () => {
    expect(resetPasswordSchema.safeParse({ password: "Password1", confirmPassword: "Password1" }).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ password: "Password1", confirmPassword: "Password2" }).success).toBe(false);
    expect(resetPasswordSchema.safeParse({ password: "password", confirmPassword: "password" }).success).toBe(false);
  });
});
