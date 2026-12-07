import { describe, expect, it } from "vitest";
import { buildConfirmSignupEmail, buildResetPasswordEmail, buildSignupOtpEmail } from "./auth-templates";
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

  it("builds 6-digit signup OTP email with escaped name and code", () => {
    const mail = buildSignupOtpEmail({ displayName: "<b>Aldwin</b>", code: "482910" });
    expect(mail.subject).toContain("482910");
    expect(mail.html).not.toContain("<b>Aldwin</b>");
    expect(mail.html).toContain("482910");
    expect(mail.text).toContain("482910");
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
  it("requires matching passwords and allows special characters", () => {
    expect(resetPasswordSchema.safeParse({ password: "p@ss!#$%^&*()", confirmPassword: "p@ss!#$%^&*()" }).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ password: "Password1", confirmPassword: "Password2" }).success).toBe(false);
    expect(resetPasswordSchema.safeParse({ password: "", confirmPassword: "" }).success).toBe(false);
  });
});
