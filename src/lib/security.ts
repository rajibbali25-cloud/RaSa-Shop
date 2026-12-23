import type { User } from 'firebase/auth';

// Initial Administrator Identity & Custom Claim (admin: true) Authorization
export const ADMIN_UID = 'vR7qUXU42pQZh1j4AJuaHUOzByr2';
export const ADMIN_EMAIL = 'rajibbali25@gmail.com';

export function isBootstrappedAdminIdentity(user: User | null): boolean {
  if (!user) return false;
  const emailMatches =
    Boolean(user.email) && user.email!.trim().toLowerCase() === ADMIN_EMAIL;
  return user.uid === ADMIN_UID && emailMatches;
}

export async function verifyAdminClaimsOrUid(
  user: User | null,
  forceRefresh = false
): Promise<boolean> {
  if (!user) return false;
  let tokenEmailVerified: boolean | undefined;
  try {
    const tokenResult = await user.getIdTokenResult(forceRefresh);
    if (tokenResult.claims?.admin === true) {
      return true;
    }
    if (typeof tokenResult.claims?.email_verified === 'boolean') {
      tokenEmailVerified = tokenResult.claims.email_verified;
    }
  } catch {
    // Continue to UID verification check
  }

  return isBootstrappedAdminIdentity(user) && tokenEmailVerified === true;
}

export interface PasswordRequirementCheck {
  minLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
  noEmailOrCommonPattern: boolean;
}

export interface PasswordValidationResult {
  isValid: boolean;
  score: number;
  checks: PasswordRequirementCheck;
  errorMessage: string | null;
}

const WEAK_PASSWORD_PATTERNS = [
  'password',
  '123456',
  '12345678',
  'qwerty',
  'admin123',
  'rasashop',
  'letmein',
  'welcome',
];

export function evaluateStrongPassword(
  password: string,
  email?: string
): PasswordValidationResult {
  const pwd = password || '';
  const lowerPwd = pwd.toLowerCase();
  const emailLocal = (email || '').split('@')[0]?.trim().toLowerCase() || '';

  const containsWeak =
    WEAK_PASSWORD_PATTERNS.some((pat) => lowerPwd.includes(pat)) ||
    (emailLocal.length >= 3 && lowerPwd.includes(emailLocal));

  const checks: PasswordRequirementCheck = {
    minLength: pwd.length >= 8 && pwd.length <= 128,
    hasUppercase: /[A-Z]/.test(pwd),
    hasLowercase: /[a-z]/.test(pwd),
    hasNumber: /[0-9]/.test(pwd),
    hasSpecial: /[^A-Za-z0-9\s]/.test(pwd),
    noEmailOrCommonPattern: !containsWeak,
  };

  const passedCount = Object.values(checks).filter(Boolean).length;
  const isValid = Object.values(checks).every(Boolean);

  let errorMessage: string | null = null;
  if (!checks.minLength) {
    errorMessage = 'Password must be between 8 and 128 characters long.';
  } else if (!checks.hasUppercase) {
    errorMessage = 'Password must include at least one uppercase letter (A-Z).';
  } else if (!checks.hasLowercase) {
    errorMessage = 'Password must include at least one lowercase letter (a-z).';
  } else if (!checks.hasNumber) {
    errorMessage = 'Password must include at least one number (0-9).';
  } else if (!checks.hasSpecial) {
    errorMessage = 'Password must include at least one special character (e.g. !@#$%^&*).';
  } else if (!checks.noEmailOrCommonPattern) {
    errorMessage = 'Password cannot contain your email name or common weak phrases.';
  }

  return {
    isValid,
    score: passedCount,
    checks,
    errorMessage,
  };
}

// --- Client-Side Login Brute-Force Cooldown (Spark Plan Friendly) ---

export type LoginScope = 'customer' | 'admin';

interface ThrottleRecord {
  failures: number;
  lockedUntil: number;
}

function getThrottleKey(scope: LoginScope): string {
  return `rasa_login_throttle_${scope}`;
}

export function getLoginThrottleState(scope: LoginScope): {
  isLocked: boolean;
  remainingSeconds: number;
  failures: number;
} {
  try {
    const raw = sessionStorage.getItem(getThrottleKey(scope));
    if (!raw) return { isLocked: false, remainingSeconds: 0, failures: 0 };
    const parsed = JSON.parse(raw) as Partial<ThrottleRecord>;
    const lockedUntil = Number(parsed.lockedUntil) || 0;
    const failures = Number(parsed.failures) || 0;
    const now = Date.now();
    if (lockedUntil > now) {
      return {
        isLocked: true,
        remainingSeconds: Math.ceil((lockedUntil - now) / 1000),
        failures,
      };
    }
    return { isLocked: false, remainingSeconds: 0, failures };
  } catch {
    return { isLocked: false, remainingSeconds: 0, failures: 0 };
  }
}

export function recordFailedLoginAttempt(scope: LoginScope): {
  isLocked: boolean;
  remainingSeconds: number;
  failures: number;
} {
  const current = getLoginThrottleState(scope);
  const nextFailures = current.failures + 1;
  let lockDurationMs = 0;

  if (nextFailures >= 8) {
    lockDurationMs = 120 * 1000; // 2 minutes after 8+ failures
  } else if (nextFailures >= 5) {
    lockDurationMs = 30 * 1000; // 30 seconds after 5+ failures
  }

  const lockedUntil = lockDurationMs > 0 ? Date.now() + lockDurationMs : 0;
  try {
    sessionStorage.setItem(
      getThrottleKey(scope),
      JSON.stringify({ failures: nextFailures, lockedUntil })
    );
  } catch {
    // Ignore storage restriction
  }

  return {
    isLocked: lockDurationMs > 0,
    remainingSeconds: Math.ceil(lockDurationMs / 1000),
    failures: nextFailures,
  };
}

export function clearLoginAttempts(scope: LoginScope): void {
  try {
    sessionStorage.removeItem(getThrottleKey(scope));
  } catch {
    // Ignore storage restriction
  }
}

// --- Session Timeout & Cross-Tab Logout Sync ---

export const CUSTOMER_IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
export const ADMIN_IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes
export const ADMIN_MAX_SESSION_AGE_MS = 8 * 60 * 60 * 1000; // 8 hours
export const AUTH_SESSION_META_KEY = 'rasa_auth_session_meta';
export const AUTH_LOGOUT_BROADCAST_KEY = 'rasa_auth_logout_broadcast';

export interface AuthSessionMeta {
  uid: string;
  isAdmin: boolean;
  startedAt: number;
  lastActivityAt: number;
}

export function readAuthSessionMeta(): AuthSessionMeta | null {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSessionMeta>;
    if (!parsed || typeof parsed.uid !== 'string') return null;
    return {
      uid: parsed.uid,
      isAdmin: Boolean(parsed.isAdmin),
      startedAt: Number(parsed.startedAt) || Date.now(),
      lastActivityAt: Number(parsed.lastActivityAt) || Date.now(),
    };
  } catch {
    return null;
  }
}

export function writeAuthSessionMeta(meta: AuthSessionMeta): void {
  try {
    localStorage.setItem(AUTH_SESSION_META_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors
  }
}

export function touchAuthSessionActivity(
  uid: string,
  isAdmin: boolean,
  resetStart = false
): AuthSessionMeta {
  const existing = readAuthSessionMeta();
  const now = Date.now();
  const next: AuthSessionMeta =
    existing && existing.uid === uid && !resetStart
      ? {
          uid,
          isAdmin: isAdmin || existing.isAdmin,
          startedAt: existing.startedAt,
          lastActivityAt: now,
        }
      : {
          uid,
          isAdmin,
          startedAt: now,
          lastActivityAt: now,
        };
  writeAuthSessionMeta(next);
  return next;
}

export function clearAuthSessionMeta(): void {
  try {
    localStorage.removeItem(AUTH_SESSION_META_KEY);
  } catch {
    // Ignore
  }
}

export function broadcastLogoutEvent(reason: string): void {
  try {
    localStorage.setItem(
      AUTH_LOGOUT_BROADCAST_KEY,
      JSON.stringify({ timestamp: Date.now(), reason })
    );
  } catch {
    // Ignore
  }
}
