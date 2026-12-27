import { useSyncExternalStore } from "react";

export type AccountKind = "client" | "employee";
export type AccountStatus = "active" | "inactive";

export interface UserAccount {
  id: string;
  email: string;
  name: string;
  kind: AccountKind;
  /** Id del cliente o empleado asociado. */
  refId: string;
  passwordHash: string;
  status: AccountStatus;
  createdAt: string;
}

export interface PublicAccount {
  id: string;
  email: string;
  name: string;
  kind: AccountKind;
  refId: string;
  status: AccountStatus;
  createdAt: string;
}

const STORAGE_KEY = "stadio.accounts.v1";
const PASSWORD_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function toPublic(account: UserAccount): PublicAccount {
  return {
    id: account.id,
    email: account.email,
    name: account.name,
    kind: account.kind,
    refId: account.refId,
    status: account.status,
    createdAt: account.createdAt,
  };
}

export function isValidEmail(email: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
}

async function hashPassword(password: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (subtle) {
    const data = new TextEncoder().encode(`stadio:${password}`);
    const digest = await subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }
  // Respaldo muy básico si no existe Web Crypto (entornos antiguos).
  let hash = 0;
  for (let index = 0; index < password.length; index += 1) {
    hash = (Math.imul(31, hash) + password.charCodeAt(index)) | 0;
  }
  return `fallback-${Math.abs(hash).toString(16)}`;
}

function normalizeAccount(value: unknown): UserAccount | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<UserAccount>;
  const valid =
    typeof raw.id === "string" &&
    typeof raw.email === "string" &&
    typeof raw.name === "string" &&
    (raw.kind === "client" || raw.kind === "employee") &&
    typeof raw.refId === "string" &&
    typeof raw.passwordHash === "string" &&
    (raw.status === "active" || raw.status === "inactive") &&
    typeof raw.createdAt === "string";
  return valid ? (raw as UserAccount) : null;
}

function read(): UserAccount[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeAccount)
      .filter((account): account is UserAccount => account !== null);
  } catch {
    return [];
  }
}

let accounts: UserAccount[] = read();
let publicAccounts: PublicAccount[] = accounts.map(toPublic);
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    /* almacenamiento no disponible */
  }
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

function commit(next: UserAccount[]): void {
  accounts = next;
  publicAccounts = accounts.map(toPublic);
  persist();
  emit();
}

function generateId(): string {
  return `acc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function generateTemporaryPassword(length = 10): string {
  const cryptoApi = globalThis.crypto;
  const output: string[] = [];
  if (cryptoApi?.getRandomValues) {
    const values = new Uint32Array(length);
    cryptoApi.getRandomValues(values);
    for (let index = 0; index < length; index += 1) {
      output.push(PASSWORD_CHARS[values[index] % PASSWORD_CHARS.length]);
    }
  } else {
    for (let index = 0; index < length; index += 1) {
      output.push(PASSWORD_CHARS[Math.floor(Math.random() * PASSWORD_CHARS.length)]);
    }
  }
  return output.join("");
}

export function subscribeAccounts(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getAccounts(): PublicAccount[] {
  return publicAccounts;
}

export function useAccounts(): PublicAccount[] {
  return useSyncExternalStore(subscribeAccounts, getAccounts, getAccounts);
}

export function findAccountByEmail(email: string): PublicAccount | undefined {
  const normalized = normalizeEmail(email);
  return publicAccounts.find((account) => account.email === normalized);
}

export function findAccountByRef(kind: AccountKind, refId: string): PublicAccount | undefined {
  return publicAccounts.find((account) => account.kind === kind && account.refId === refId);
}

export function isEmailRegistered(email: string): boolean {
  const normalized = normalizeEmail(email);
  return accounts.some((account) => account.email === normalized);
}

export type CreateAccountResult =
  | { ok: true; account: PublicAccount; temporaryPassword: string }
  | { ok: false; message: string };

export async function createAccount(input: {
  email: string;
  name: string;
  kind: AccountKind;
  refId: string;
}): Promise<CreateAccountResult> {
  const email = normalizeEmail(input.email);
  if (!isValidEmail(email)) {
    return { ok: false, message: "Introduce un correo electrónico válido." };
  }
  if (isEmailRegistered(email)) {
    return { ok: false, message: "Ya existe una cuenta con ese correo electrónico." };
  }
  if (findAccountByRef(input.kind, input.refId)) {
    return { ok: false, message: "Este usuario ya tiene una cuenta de acceso." };
  }

  const temporaryPassword = generateTemporaryPassword();
  const account: UserAccount = {
    id: generateId(),
    email,
    name: input.name,
    kind: input.kind,
    refId: input.refId,
    passwordHash: await hashPassword(temporaryPassword),
    status: "active",
    createdAt: new Date().toISOString(),
  };
  commit([...accounts, account]);
  return { ok: true, account: toPublic(account), temporaryPassword };
}

export type VerifyAccountResult =
  | { ok: true; account: PublicAccount }
  | { ok: false; code: "not_found" | "invalid_password" | "inactive"; message: string };

export async function verifyAccount(
  email: string,
  password: string
): Promise<VerifyAccountResult> {
  const normalized = normalizeEmail(email);
  const account = accounts.find((item) => item.email === normalized);
  if (!account) {
    return { ok: false, code: "not_found", message: "No existe ninguna cuenta con ese correo electrónico." };
  }
  if (account.status !== "active") {
    return { ok: false, code: "inactive", message: "Esta cuenta está desactivada. Contacta con el gimnasio." };
  }
  const hash = await hashPassword(password);
  if (hash !== account.passwordHash) {
    return { ok: false, code: "invalid_password", message: "La contraseña no es correcta." };
  }
  return { ok: true, account: toPublic(account) };
}

export async function resetAccountPassword(email: string): Promise<string | null> {
  const normalized = normalizeEmail(email);
  const account = accounts.find((item) => item.email === normalized);
  if (!account) return null;
  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(temporaryPassword);
  commit(
    accounts.map((item) =>
      item.id === account.id ? { ...item, passwordHash } : item
    )
  );
  return temporaryPassword;
}

export function updateAccountStatusByRef(
  kind: AccountKind,
  refId: string,
  status: AccountStatus
): void {
  if (!accounts.some((account) => account.kind === kind && account.refId === refId)) return;
  commit(
    accounts.map((account) =>
      account.kind === kind && account.refId === refId ? { ...account, status } : account
    )
  );
}

export function syncAccountContact(
  kind: AccountKind,
  refId: string,
  patch: { email?: string; name?: string }
): void {
  if (!accounts.some((account) => account.kind === kind && account.refId === refId)) return;
  const nextEmail = patch.email ? normalizeEmail(patch.email) : undefined;
  if (nextEmail && accounts.some((account) => account.email === nextEmail && !(account.kind === kind && account.refId === refId))) {
    return;
  }
  commit(
    accounts.map((account) =>
      account.kind === kind && account.refId === refId
        ? {
            ...account,
            email: nextEmail ?? account.email,
            name: patch.name?.trim() || account.name,
          }
        : account
    )
  );
}

export function removeAccountByRef(kind: AccountKind, refId: string): void {
  if (!accounts.some((account) => account.kind === kind && account.refId === refId)) return;
  commit(accounts.filter((account) => !(account.kind === kind && account.refId === refId)));
}

export async function changeAccountPassword(
  email: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (newPassword.length < 6) {
    return { ok: false, message: "La contraseña debe tener al menos 6 caracteres." };
  }
  const verified = await verifyAccount(email, currentPassword);
  if (!verified.ok) return { ok: false, message: verified.message };
  const normalized = normalizeEmail(email);
  const passwordHash = await hashPassword(newPassword);
  commit(
    accounts.map((account) =>
      account.email === normalized ? { ...account, passwordHash } : account
    )
  );
  return { ok: true };
}
