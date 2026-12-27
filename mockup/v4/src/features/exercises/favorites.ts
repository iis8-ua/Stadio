import { useSyncExternalStore } from "react";

/**
 * Favoritos de ejercicios, persistidos en localStorage.
 * Store en memoria + suscripción (mismo patrón que el tema y los permisos).
 */
const STORAGE_KEY = "stadio.exerciseFavorites";

function read(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

let favorites: string[] = read();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function persist(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
  } catch {
    // Ignora errores de almacenamiento (modo privado, cuota, etc.).
  }
}

export function getFavorites(): string[] {
  return favorites;
}

export function isFavorite(id: string): boolean {
  return favorites.includes(id);
}

export function toggleFavorite(id: string): void {
  favorites = favorites.includes(id) ? favorites.filter((x) => x !== id) : [...favorites, id];
  persist();
  emit();
}

export function useFavorites(): string[] {
  return useSyncExternalStore(subscribe, getFavorites, getFavorites);
}
