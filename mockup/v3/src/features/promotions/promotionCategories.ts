import { useSyncExternalStore } from "react";
import { getPromotions } from "./promotionsStore";

export interface PromotionCategoryConfig {
  id: string;
  label: string;
}

const STORAGE_KEY = "stadio.promotionCategories.v1";

export const DEFAULT_PROMOTION_CATEGORIES: PromotionCategoryConfig[] = [
  { id: "offer", label: "Ofertas" },
  { id: "school", label: "Escuelas" },
  { id: "league", label: "Ligas y competiciones" },
  { id: "service", label: "Actividades y servicios" },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function read(): PromotionCategoryConfig[] {
  if (typeof window === "undefined") return [...DEFAULT_PROMOTION_CATEGORIES];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...DEFAULT_PROMOTION_CATEGORIES];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [...DEFAULT_PROMOTION_CATEGORIES];
    const categories = parsed.filter(isRecord).flatMap((item) => {
      if (typeof item.id !== "string" || typeof item.label !== "string") return [];
      return [{ id: item.id, label: item.label }];
    });
    return categories.length > 0 ? categories : [...DEFAULT_PROMOTION_CATEGORIES];
  } catch {
    return [...DEFAULT_PROMOTION_CATEGORIES];
  }
}

let categories: PromotionCategoryConfig[] = read();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(categories));
  } catch {
    /* almacenamiento no disponible */
  }
}

export function getPromotionCategories(): PromotionCategoryConfig[] {
  return categories;
}

export function usePromotionCategories(): PromotionCategoryConfig[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getPromotionCategories,
    getPromotionCategories
  );
}

export function promotionCategoryLabel(id: string, list = categories): string {
  return list.find((category) => category.id === id)?.label ?? id;
}

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function validateLabel(label: string, ignoreId?: string): string | null {
  const clean = label.trim();
  if (clean.length < 2) return "El nombre debe tener al menos 2 caracteres.";
  if (clean.length > 40) return "El nombre no puede superar 40 caracteres.";
  if (
    categories.some(
      (category) =>
        category.id !== ignoreId && category.label.toLowerCase() === clean.toLowerCase()
    )
  ) {
    return "Ya existe una categoría con ese nombre.";
  }
  return null;
}

export function createPromotionCategory(
  label: string
): { ok: true; category: PromotionCategoryConfig } | { ok: false; error: string } {
  const error = validateLabel(label);
  if (error) return { ok: false, error };
  const clean = label.trim();

  const base = slugify(clean) || "categoria";
  let id = `cat-${base}`;
  let suffix = 2;
  while (categories.some((category) => category.id === id)) {
    id = `cat-${base}-${suffix}`;
    suffix += 1;
  }

  const category = { id, label: clean };
  categories = [...categories, category];
  persist();
  emit();
  return { ok: true, category };
}

export function promotionCategoryUsage(id: string): number {
  return getPromotions().filter((promotion) => promotion.category === id).length;
}

export function updatePromotionCategory(
  id: string,
  label: string
): { ok: true } | { ok: false; error: string } {
  if (!categories.some((category) => category.id === id)) {
    return { ok: false, error: "La categoría no existe." };
  }
  const error = validateLabel(label, id);
  if (error) return { ok: false, error };

  categories = categories.map((category) =>
    category.id === id ? { ...category, label: label.trim() } : category
  );
  persist();
  emit();
  return { ok: true };
}

export function deletePromotionCategory(
  id: string
): { ok: true } | { ok: false; error: string } {
  if (!categories.some((category) => category.id === id)) {
    return { ok: false, error: "La categoría no existe." };
  }
  const usage = promotionCategoryUsage(id);
  if (usage > 0) {
    return {
      ok: false,
      error: `No se puede eliminar: hay ${usage} ${usage === 1 ? "publicación asociada" : "publicaciones asociadas"}.`,
    };
  }
  categories = categories.filter((category) => category.id !== id);
  persist();
  emit();
  return { ok: true };
}

/** Restaura las cuatro categorías base sin eliminar las personalizadas. */
export function restoreDefaultPromotionCategories(): void {
  const existing = new Set(categories.map((category) => category.id));
  const missing = DEFAULT_PROMOTION_CATEGORIES.filter((category) => !existing.has(category.id));
  if (missing.length === 0) return;
  categories = [...missing, ...categories];
  persist();
  emit();
}
