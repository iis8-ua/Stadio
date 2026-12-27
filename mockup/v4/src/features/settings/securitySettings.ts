import { useSyncExternalStore } from "react";

export interface PasswordPolicy {
  minLength: number;
  requireMixedCase: boolean;
  requireNumbers: boolean;
  requireSymbols: boolean;
}

export interface SecuritySettingsData {
  twoFactorEnabled: boolean;
  passwordPolicy: PasswordPolicy;
  autoLogoutMinutes: number;
  /** Último inicio de sesión registrado por la aplicación. */
  lastLoginAt?: string;
}

export interface ActiveSession {
  id: string;
  browser: string;
  operatingSystem: string;
  location: string;
  lastActivity: string;
  current: boolean;
}

const SECURITY_KEY = "stadio.securitySettings.v1";
const SESSIONS_KEY = "stadio.activeSessions.v1";

export const DEFAULT_PASSWORD_POLICY: PasswordPolicy = {
  minLength: 8,
  requireMixedCase: true,
  requireNumbers: true,
  requireSymbols: false,
};

const DEFAULT_SECURITY: SecuritySettingsData = {
  twoFactorEnabled: true,
  passwordPolicy: DEFAULT_PASSWORD_POLICY,
  autoLogoutMinutes: 30,
};

const DEFAULT_SESSIONS: ActiveSession[] = [
  {
    id: "session-current",
    browser: "Chrome",
    operatingSystem: "macOS",
    location: "Alicante, ES",
    lastActivity: new Date().toISOString(),
    current: true,
  },
  {
    id: "session-mobile",
    browser: "Safari",
    operatingSystem: "iOS",
    location: "Alicante, ES",
    lastActivity: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    current: false,
  },
  {
    id: "session-office",
    browser: "Firefox",
    operatingSystem: "Windows",
    location: "Valencia, ES",
    lastActivity: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    current: false,
  },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function readSecurity(): SecuritySettingsData {
  if (typeof window === "undefined") return { ...DEFAULT_SECURITY, passwordPolicy: { ...DEFAULT_PASSWORD_POLICY } };
  try {
    const raw = window.localStorage.getItem(SECURITY_KEY);
    if (!raw) return { ...DEFAULT_SECURITY, passwordPolicy: { ...DEFAULT_PASSWORD_POLICY } };
    const parsed = JSON.parse(raw) as unknown;
    if (!isRecord(parsed)) return { ...DEFAULT_SECURITY, passwordPolicy: { ...DEFAULT_PASSWORD_POLICY } };
    const policy = isRecord(parsed.passwordPolicy) ? parsed.passwordPolicy : {};
    const minLength =
      typeof policy.minLength === "number" && policy.minLength >= 8 && policy.minLength <= 64
        ? policy.minLength
        : DEFAULT_PASSWORD_POLICY.minLength;
    return {
      twoFactorEnabled:
        typeof parsed.twoFactorEnabled === "boolean"
          ? parsed.twoFactorEnabled
          : DEFAULT_SECURITY.twoFactorEnabled,
      passwordPolicy: {
        minLength,
        requireMixedCase: Boolean(policy.requireMixedCase),
        requireNumbers: Boolean(policy.requireNumbers),
        requireSymbols: Boolean(policy.requireSymbols),
      },
      autoLogoutMinutes:
        typeof parsed.autoLogoutMinutes === "number" && parsed.autoLogoutMinutes >= 0
          ? parsed.autoLogoutMinutes
          : DEFAULT_SECURITY.autoLogoutMinutes,
      lastLoginAt: typeof parsed.lastLoginAt === "string" ? parsed.lastLoginAt : undefined,
    };
  } catch {
    return { ...DEFAULT_SECURITY, passwordPolicy: { ...DEFAULT_PASSWORD_POLICY } };
  }
}

function readSessions(): ActiveSession[] {
  if (typeof window === "undefined") return DEFAULT_SESSIONS;
  try {
    const raw = window.localStorage.getItem(SESSIONS_KEY);
    if (!raw) return DEFAULT_SESSIONS;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return DEFAULT_SESSIONS;
    const sessions = parsed.filter(isRecord).flatMap((session) => {
      if (
        typeof session.id !== "string" ||
        typeof session.browser !== "string" ||
        typeof session.operatingSystem !== "string"
      ) {
        return [];
      }
      return [
        {
          id: session.id,
          browser: session.browser,
          operatingSystem: session.operatingSystem,
          location: typeof session.location === "string" ? session.location : "No disponible",
          lastActivity:
            typeof session.lastActivity === "string" ? session.lastActivity : new Date().toISOString(),
          current: Boolean(session.current),
        },
      ];
    });
    return sessions.length ? sessions : DEFAULT_SESSIONS;
  } catch {
    return DEFAULT_SESSIONS;
  }
}

let security: SecuritySettingsData = readSecurity();
let sessions: ActiveSession[] = readSessions();
const securityListeners = new Set<() => void>();
const sessionListeners = new Set<() => void>();

function emitSecurity(): void {
  for (const listener of securityListeners) listener();
}

function emitSessions(): void {
  for (const listener of sessionListeners) listener();
}

function persistSecurity(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SECURITY_KEY, JSON.stringify(security));
  } catch {
    /* almacenamiento no disponible */
  }
}

function persistSessions(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch {
    /* almacenamiento no disponible */
  }
}

export function getSecuritySettings(): SecuritySettingsData {
  return security;
}

export function useSecuritySettings(): SecuritySettingsData {
  return useSyncExternalStore(
    (listener) => {
      securityListeners.add(listener);
      return () => securityListeners.delete(listener);
    },
    getSecuritySettings,
    getSecuritySettings
  );
}

export function updateSecuritySettings(patch: Partial<SecuritySettingsData>): void {
  security = {
    ...security,
    ...patch,
    passwordPolicy: patch.passwordPolicy
      ? { ...security.passwordPolicy, ...patch.passwordPolicy }
      : security.passwordPolicy,
  };
  persistSecurity();
  emitSecurity();
}

export function setTwoFactorEnabled(enabled: boolean): void {
  updateSecuritySettings({ twoFactorEnabled: enabled });
}

/** Registra el inicio de sesión y actualiza la actividad de la sesión actual. */
export function recordLogin(): void {
  const now = new Date().toISOString();
  updateSecuritySettings({ lastLoginAt: now });
  sessions = sessions.map((session) =>
    session.current ? { ...session, lastActivity: now } : session
  );
  persistSessions();
  emitSessions();
}

export function getActiveSessions(): ActiveSession[] {
  return sessions;
}

export function useActiveSessions(): ActiveSession[] {
  return useSyncExternalStore(
    (listener) => {
      sessionListeners.add(listener);
      return () => sessionListeners.delete(listener);
    },
    getActiveSessions,
    getActiveSessions
  );
}

export function closeSession(id: string): void {
  sessions = sessions.filter((session) => session.id !== id || session.current);
  persistSessions();
  emitSessions();
}

export function closeOtherSessions(): void {
  sessions = sessions.filter((session) => session.current);
  persistSessions();
  emitSessions();
}

export function validatePassword(password: string, policy: PasswordPolicy): string | null {
  if (password.length < policy.minLength) {
    return `La contraseña debe tener al menos ${policy.minLength} caracteres.`;
  }
  if (policy.requireMixedCase && !(/[a-z]/.test(password) && /[A-Z]/.test(password))) {
    return "La contraseña debe incluir mayúsculas y minúsculas.";
  }
  if (policy.requireNumbers && !/\d/.test(password)) {
    return "La contraseña debe incluir al menos un número.";
  }
  if (policy.requireSymbols && !/[^A-Za-z0-9]/.test(password)) {
    return "La contraseña debe incluir al menos un símbolo.";
  }
  return null;
}
