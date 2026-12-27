import { useSyncExternalStore } from "react";
import type { Client } from "../../types";
import { clients as seedClients } from "../../data/users";

const STORAGE_KEY = "stadio.clients.v1";

function cloneList(list: Client[]): Client[] {
  return list.map((client) => ({ ...client }));
}

function normalizeList(value: unknown): Client[] | null {
  if (!Array.isArray(value)) return null;
  const output: Client[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const raw = item as Partial<Client>;
    if (
      typeof raw.id !== "string" ||
      typeof raw.name !== "string" ||
      typeof raw.email !== "string"
    ) {
      continue;
    }
    const seed = seedClients.find((client) => client.id === raw.id);
    output.push({
      ...(seed ?? {
        phone: "",
        initials: raw.name.slice(0, 2).toUpperCase(),
        color: "#111111",
        goal: "Salud general",
        routine: "—",
        frequency: "2 días/semana",
        sex: "Hombre",
        birthDate: "",
        weight: 0,
        targetWeight: 0,
        lastWorkout: "Nunca",
        progress: 0,
        status: "active",
        joined: new Date().toLocaleDateString("es-ES"),
      }),
      ...raw,
    } as Client);
  }
  return output;
}

function read(): Client[] {
  if (typeof window === "undefined") return cloneList(seedClients);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneList(seedClients);
    return normalizeList(JSON.parse(raw) as unknown) ?? cloneList(seedClients);
  } catch {
    return cloneList(seedClients);
  }
}

let clients: Client[] = read();

/** Mantiene sincronizado el array exportado por `data/users.ts` para consumidores antiguos. */
function syncPublicList(next: Client[]): void {
  seedClients.splice(0, seedClients.length, ...next);
}

syncPublicList(clients);

const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clients));
  } catch {
    /* almacenamiento no disponible */
  }
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

function commit(next: Client[]): void {
  clients = next;
  syncPublicList(clients);
  persist();
  emit();
}

export function subscribeClients(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getClients(): Client[] {
  return clients;
}

export function findClientById(id: string | null | undefined): Client | undefined {
  if (!id) return undefined;
  return clients.find((client) => client.id === id);
}

export function addClient(client: Client): void {
  commit([...clients, { ...client }]);
}

export function updateClient(id: string, patch: Partial<Client>): void {
  commit(clients.map((client) => (client.id === id ? { ...client, ...patch } : client)));
}

export function removeClient(id: string): void {
  commit(clients.filter((client) => client.id !== id));
}

export function useClients(): Client[] {
  return useSyncExternalStore(subscribeClients, getClients, getClients);
}

export function useClient(id: string | null | undefined): Client | undefined {
  const list = useClients();
  if (!id) return undefined;
  return list.find((client) => client.id === id);
}
