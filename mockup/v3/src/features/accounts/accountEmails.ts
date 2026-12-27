import { useSyncExternalStore } from "react";
import type { AccountKind, PublicAccount } from "./accountsStore";

export interface AccountEmail {
  id: string;
  accountId: string;
  to: string;
  name: string;
  kind: AccountKind;
  portal: string;
  subject: string;
  body: string;
  temporaryPassword: string;
  createdAt: string;
}

const STORAGE_KEY = "stadio.accountEmails.v1";
const MAX_EMAILS = 50;

function normalizeEmailRecord(value: unknown): AccountEmail | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<AccountEmail>;
  const valid =
    typeof raw.id === "string" &&
    typeof raw.accountId === "string" &&
    typeof raw.to === "string" &&
    typeof raw.name === "string" &&
    (raw.kind === "client" || raw.kind === "employee") &&
    typeof raw.portal === "string" &&
    typeof raw.subject === "string" &&
    typeof raw.body === "string" &&
    typeof raw.temporaryPassword === "string" &&
    typeof raw.createdAt === "string";
  return valid ? (raw as AccountEmail) : null;
}

function read(): AccountEmail[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeEmailRecord)
      .filter((email): email is AccountEmail => email !== null);
  } catch {
    return [];
  }
}

let emails: AccountEmail[] = read();
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(emails));
  } catch {
    /* almacenamiento no disponible */
  }
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

function commit(next: AccountEmail[]): void {
  emails = next.slice(0, MAX_EMAILS);
  persist();
  emit();
}

export function buildAccountEmail(input: {
  account: PublicAccount;
  temporaryPassword: string;
  portal: string;
}): AccountEmail {
  const { account, temporaryPassword, portal } = input;
  const subject =
    account.kind === "client"
      ? "Bienvenido a STADIO · Tu cuenta de acceso"
      : "Bienvenido/a al equipo de STADIO · Tu cuenta de acceso";
  const body = [
    `Hola, ${account.name}:`,
    "",
    `Se ha creado tu cuenta de acceso a la aplicación de STADIO (${portal}).`,
    "",
    `Usuario: ${account.email}`,
    `Contraseña temporal: ${temporaryPassword}`,
    "",
    "Puedes iniciar sesión desde la pantalla de acceso con estas credenciales.",
    "Te recomendamos cambiar la contraseña temporal después del primer acceso.",
    "",
    "Si no esperabas este correo, ponte en contacto con el gimnasio.",
  ].join("\n");

  return {
    id: `mail-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    accountId: account.id,
    to: account.email,
    name: account.name,
    kind: account.kind,
    portal,
    subject,
    body,
    temporaryPassword,
    createdAt: new Date().toISOString(),
  };
}

export function recordAccountEmail(email: AccountEmail): void {
  commit([email, ...emails]);
}

export function subscribeAccountEmails(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getAccountEmails(): AccountEmail[] {
  return emails;
}

export function useAccountEmails(): AccountEmail[] {
  return useSyncExternalStore(subscribeAccountEmails, getAccountEmails, getAccountEmails);
}
