function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrapEmailLayout(input: {
  title: string;
  greeting: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  footer: string;
}): string {
  const safeUrl = escapeHtml(input.ctaUrl);
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#0f1115;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#f4f4f5;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background:#181a20;border:1px solid #2a2e38;border-radius:16px;overflow:hidden;">
      <tr>
        <td style="padding:28px 28px 12px;">
          <div style="font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#f5c518;">egamesbnsph</div>
          <h1 style="margin:10px 0 0;font-size:20px;line-height:1.3;color:#ffffff;">${escapeHtml(input.title)}</h1>
        </td>
      </tr>
      <tr>
        <td style="padding:8px 28px 20px;font-size:14px;line-height:1.6;color:#d4d4d8;">
          <p style="margin:0 0 12px;">${escapeHtml(input.greeting)}</p>
          <p style="margin:0 0 22px;">${escapeHtml(input.body)}</p>
          <a href="${safeUrl}" style="display:inline-block;padding:12px 22px;background:#f5c518;color:#111318;font-weight:700;font-size:14px;text-decoration:none;border-radius:10px;">
            ${escapeHtml(input.ctaLabel)}
          </a>
          <p style="margin:20px 0 0;font-size:12px;color:#a1a1aa;word-break:break-all;">
            If the button does not work, copy and paste this link into your browser:<br />
            <a href="${safeUrl}" style="color:#f5c518;text-decoration:underline;">${safeUrl}</a>
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:16px 28px 24px;border-top:1px solid #262a33;font-size:12px;line-height:1.5;color:#71717a;">
          ${escapeHtml(input.footer)}
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function buildSignupOtpEmail(input: { displayName: string; code: string }) {
  const cleanName = input.displayName.trim() || "there";
  const subject = `${input.code} is your egamesbnsph verification code`;
  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#0f1115;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#f4f4f5;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background:#181a20;border:1px solid #2a2e38;border-radius:16px;overflow:hidden;">
      <tr>
        <td style="padding:28px 28px 12px;">
          <div style="font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#f5c518;">egamesbnsph</div>
          <h1 style="margin:10px 0 0;font-size:20px;line-height:1.3;color:#ffffff;">Verify your email address</h1>
        </td>
      </tr>
      <tr>
        <td style="padding:8px 28px 24px;font-size:14px;line-height:1.6;color:#d4d4d8;">
          <p style="margin:0 0 12px;">Hi ${escapeHtml(cleanName)},</p>
          <p style="margin:0 0 20px;">Enter this 6-digit code on egamesbnsph to finish creating your account:</p>
          <div style="margin:0 0 20px;padding:16px 20px;background:#111318;border:1px solid #2e3340;border-radius:12px;text-align:center;font-family:'SFMono-Regular',Consolas,monospace;font-size:30px;font-weight:700;letter-spacing:0.28em;color:#f5c518;">
            ${escapeHtml(input.code)}
          </div>
          <p style="margin:0;font-size:12px;color:#a1a1aa;">This code expires in 10 minutes. Never share it with anyone.</p>
        </td>
      </tr>
      <tr>
        <td style="padding:16px 28px 24px;border-top:1px solid #262a33;font-size:12px;line-height:1.5;color:#71717a;">
          If you did not try to register on egamesbnsph, you can safely ignore this email.
        </td>
      </tr>
    </table>
  </body>
</html>`;
  const text = [
    `Hi ${cleanName},`,
    "",
    `Your egamesbnsph verification code is: ${input.code}`,
    "",
    "Enter this 6-digit code on egamesbnsph to finish creating your account. It expires in 10 minutes.",
    "If you did not request this code, you can ignore this email.",
  ].join("\n");
  return { subject, html, text };
}

export function buildConfirmSignupEmail(input: { displayName: string; confirmUrl: string }) {
  const cleanName = input.displayName.trim() || "there";
  const subject = "Confirm your egamesbnsph account";
  const html = wrapEmailLayout({
    title: "Confirm your email address",
    greeting: `Hi ${cleanName},`,
    body: "Thanks for registering on egamesbnsph. Click the button below to verify your email address and activate your account.",
    ctaLabel: "Confirm Email",
    ctaUrl: input.confirmUrl,
    footer: "If you did not create an egamesbnsph account, you can safely ignore this email.",
  });
  const text = [
    `Hi ${cleanName},`,
    "",
    "Thanks for registering on egamesbnsph. Open this link to confirm your email address:",
    input.confirmUrl,
    "",
    "If you did not create an egamesbnsph account, you can ignore this email.",
  ].join("\n");
  return { subject, html, text };
}

export function buildResetPasswordEmail(input: { resetUrl: string }) {
  const subject = "Reset your egamesbnsph password";
  const html = wrapEmailLayout({
    title: "Reset your password",
    greeting: "Hello,",
    body: "We received a request to reset your egamesbnsph password. Click the button below to set a new password.",
    ctaLabel: "Reset Password",
    ctaUrl: input.resetUrl,
    footer: "If you did not request a password reset, you can safely ignore this email. Your password will not change.",
  });
  const text = [
    "Hello,",
    "",
    "We received a request to reset your egamesbnsph password. Open this link to set a new password:",
    input.resetUrl,
    "",
    "If you did not request a password reset, you can ignore this email.",
  ].join("\n");
  return { subject, html, text };
}
