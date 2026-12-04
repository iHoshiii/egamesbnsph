// Converts technical DB, network, auth, and storage errors into plain user-friendly messages
const TECHNICAL_PATTERN =
  /prisma|postgres|supabase|sql|uuid|invocation|constraint|econn|enotfound|etimedout|typeerror|referenceerror|syntaxerror|unexpected token|json|status 5\d\d|https?:\/\/|\n/i;

function getErrorCode(err: unknown): string {
  if (typeof err === "object" && err !== null && "code" in err) {
    const code = (err as { code?: unknown }).code;
    if (typeof code === "string") return code;
  }
  return "";
}

function getRawMessage(err: unknown): string {
  if (typeof err === "string") return err.trim();
  if (err instanceof Error) return err.message.trim();
  if (typeof err === "object" && err !== null && "message" in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === "string") return msg.trim();
  }
  return "";
}

export function toUserErrorMessage(
  err: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  const code = getErrorCode(err);
  const raw = getRawMessage(err);
  const lower = raw.toLowerCase();

  if (["P1001", "P1002", "P1008", "P2024"].includes(code)) {
    return "The server is busy right now. Please wait a moment and try again.";
  }
  if (code === "P2002") return "That entry already exists. Please use a different value.";
  if (code === "P2025") return "That item is no longer available. Please refresh the page.";
  if (code === "P2003") return "This action could not be completed because related data changed. Please refresh.";

  if (!raw) return fallback;

  if (lower.includes("unsupported provider") || lower.includes("provider is not enabled")) {
    return "This sign-in option is not enabled yet. Please sign in with email for now.";
  }
  if (lower.includes("invalid login credentials")) {
    return "Incorrect email or password.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please verify your email first. Check your inbox for the confirmation link.";
  }
  if (lower.includes("user already registered") || lower.includes("already been registered")) {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (lower.includes("jwt expired") || lower.includes("auth session missing") || lower.includes("refresh token")) {
    return "Your session expired. Please sign in again.";
  }
  if (lower.includes("password should be at least")) {
    return "Password is too short. Please use at least 8 characters.";
  }
  if (lower.includes("captcha")) {
    return "Verification check expired or failed. Please try again.";
  }
  if (lower.includes("for security purposes, you can only request this after") || lower.includes("over_request_rate_limit")) {
    return "Too many attempts. Please wait a minute and try again.";
  }
  if (
    lower.includes("can't reach database") ||
    lower.includes("connection terminated") ||
    lower.includes("too many clients") ||
    lower.includes("pool timeout") ||
    lower.includes("econnrefused") ||
    lower.includes("etimedout")
  ) {
    return "The server is busy right now. Please wait a moment and try again.";
  }
  if (
    lower.includes("failed to fetch") ||
    lower.includes("load failed") ||
    lower.includes("networkerror") ||
    lower.includes("fetch failed") ||
    lower.includes("unexpected token")
  ) {
    return "Connection issue. Please check your internet and try again.";
  }
  if (
    lower.includes("payload too large") ||
    lower.includes("entity too large") ||
    lower.includes("body exceeded") ||
    lower.includes("413")
  ) {
    return "The file is too large. Please upload a smaller image or video.";
  }
  if (
    lower.includes("accessdenied") ||
    lower.includes("signaturedoesnotmatch") ||
    lower.includes("bucket not found") ||
    lower.includes("r2 ")
  ) {
    return "File upload is temporarily unavailable. Please try again in a moment.";
  }

  // Hide any remaining raw technical error or stack trace behind the plain fallback
  if (raw.length > 220 || TECHNICAL_PATTERN.test(raw)) {
    return fallback;
  }

  return raw;
}
