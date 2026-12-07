export type AppRole = "USER" | "MIDMAN" | "ADMIN";

export interface RoleSubject {
  id: string;
  roles: string[];
  midmanStatus?: string | null;
}

export interface AuthActionState {
  error?: string;
  success?: string;
  pendingEmail?: string;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}
