// One place that turns Firebase Auth codes into text for students.

export type AuthErrorKind = "recoverable" | "configuration";

const CONFIG = "Sign-in is not available right now because of a setup problem on our side. The lab and lessons still work.";

const MESSAGES: Record<string, [string, AuthErrorKind?]> = {
  "not-configured": [CONFIG, "configuration"],
  "invalid-api-key": [CONFIG, "configuration"],
  "api-key-not-valid": [CONFIG, "configuration"],
  "configuration-not-found": [CONFIG, "configuration"],
  "operation-not-allowed": [CONFIG, "configuration"],
  "unauthorized-domain": [CONFIG, "configuration"],
  "unauthorized-continue-uri": [CONFIG, "configuration"],
  "invalid-continue-uri": [CONFIG, "configuration"],
  "invalid-credential": ["That email and password do not match. Check both and try again."],
  "invalid-login-credentials": ["That email and password do not match. Check both and try again."],
  "wrong-password": ["That email and password do not match. Check both and try again."],
  "user-not-found": ["That email and password do not match. Check both and try again."],
  "invalid-email": ["Enter a valid email address, such as name@example.com."],
  "email-already-in-use": ["An account already uses this email. Log in instead, or reset your password."],
  "weak-password": ["Choose a stronger password with at least 8 characters."],
  "user-disabled": ["This account has been disabled."],
  "network-request-failed": ["We could not reach the sign-in service. Check your connection and try again."],
  "too-many-requests": ["Too many attempts. Wait a few minutes, then try again."],
  "deadline-exceeded": ["The sign-in service took too long to answer. Try again."],
};

export function authErrorCode(error: unknown): string {
  const code = String((error as { code?: unknown })?.code ?? "unknown").replace(/^auth\//, "");
  return code.startsWith("api-key-not-valid") ? "api-key-not-valid" : code;
}

export function describeAuthError(error: unknown): { code: string; message: string; kind: AuthErrorKind } {
  const code = authErrorCode(error);
  const [message, kind = "recoverable"] = MESSAGES[code] ?? ["Something went wrong. Please try again."];
  if (process.env.NODE_ENV !== "production") console.info(`Auth request failed: ${code}`);
  return { code, message, kind };
}

export const isContinueUrlError = (error: unknown) =>
  ["unauthorized-continue-uri", "invalid-continue-uri", "unauthorized-domain"].includes(authErrorCode(error));
