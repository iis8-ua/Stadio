import { useSyncExternalStore } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BadgePercent,
  GraduationCap,
  Trophy,
} from "lucide-react";
import {
  ACTION_LABEL,
  PROMOTIONS,
  type Promotion,
  type PromotionAction,
  type PromotionAdminStatus,
  type PromotionCategory,
} from "./promotions";

const STORAGE_KEY = "stadio.promotions.v1";

const CATEGORY_ICON: Record<string, LucideIcon> = {
  offer: BadgePercent,
  school: GraduationCap,
  league: Trophy,
  service: Activity,
};

const CATEGORY_VISUAL: Record<string, string> = {
  offer: "from-stadio-red to-red-900",
  school: "from-emerald-600 to-teal-800",
  league: "from-amber-600 to-orange-700",
  service: "from-cyan-600 to-blue-800",
};

const ADMIN_STATUSES: PromotionAdminStatus[] = [
  "draft",
  "scheduled",
  "active",
  "finished",
  "disabled",
];

const ACTIONS: PromotionAction[] = ["signup", "reserve", "conditions", "info"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function stringValue(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

function normaliseStatus(value: unknown): PromotionAdminStatus {
  return ADMIN_STATUSES.includes(value as PromotionAdminStatus)
    ? (value as PromotionAdminStatus)
    : "active";
}

function normaliseCategory(value: unknown): PromotionCategory {
  const category = stringValue(value).trim();
  return category || "offer";
}

function normaliseAction(value: unknown): PromotionAction {
  return ACTIONS.includes(value as PromotionAction) ? (value as PromotionAction) : "info";
}

function normaliseConditions(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
  }
  if (typeof value === "string") {
    return value.split("\n").map((item) => item.trim()).filter(Boolean);
  }
  return [];
}

function normalisePromotion(raw: unknown, index: number): Promotion | null {
  if (!isRecord(raw)) return null;
  const id = stringValue(raw.id).trim();
  const title = stringValue(raw.title).trim();
  const category = normaliseCategory(raw.category);
  if (!id || !title) return null;
  const action = normaliseAction(raw.action);
  return {
    id,
    category,
    title,
    shortDescription: stringValue(raw.shortDescription),
    description: stringValue(raw.description),
    icon: CATEGORY_ICON[category] ?? CATEGORY_ICON.offer,
    image: optionalString(raw.image),
    visual: stringValue(raw.visual, "").trim() || CATEGORY_VISUAL[category] || CATEGORY_VISUAL.offer,
    startDate: optionalString(raw.startDate),
    endDate: optionalString(raw.endDate),
    dateLabel: optionalString(raw.dateLabel),
    featured: Boolean(raw.featured),
    action,
    actionLabel: stringValue(raw.actionLabel, ACTION_LABEL[action]),
    href: optionalString(raw.href),
    external: Boolean(raw.external),
    price: optionalString(raw.price),
    discount: optionalString(raw.discount),
    audience: optionalString(raw.audience),
    conditions: normaliseConditions(raw.conditions),
    seats: typeof raw.seats === "number" ? raw.seats : undefined,
    notify: {
      canNotify: Boolean(isRecord(raw.notify) && raw.notify.canNotify),
      text: isRecord(raw.notify) ? optionalString(raw.notify.text) : undefined,
      publishAt: isRecord(raw.notify) ? optionalString(raw.notify.publishAt) : undefined,
    },
    adminStatus: normaliseStatus(raw.adminStatus),
    visible: raw.visible !== false,
    position: typeof raw.position === "number" && Number.isFinite(raw.position) ? raw.position : index,
    badgeLabel: optionalString(raw.badgeLabel),
    complementaryInfo: optionalString(raw.complementaryInfo),
    importantDates: optionalString(raw.importantDates),
    contact: optionalString(raw.contact),
    registration: optionalString(raw.registration),
  };
}

function seed(): Promotion[] {
  return PROMOTIONS.map((promotion, index) => ({
    ...promotion,
    adminStatus: "active",
    visible: true,
    position: index,
    conditions: [...(promotion.conditions ?? [])],
  }));
}

function ensureSingleFeatured(list: Promotion[]): Promotion[] {
  let seen = false;
  return list.map((promotion) => {
    if (!promotion.featured) return promotion;
    if (seen) return { ...promotion, featured: false };
    seen = true;
    return promotion;
  });
}

function read(): Promotion[] {
  if (typeof window === "undefined") return seed();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return seed();
    const normalized = parsed
      .map((item, index) => normalisePromotion(item, index))
      .filter((promotion): promotion is Promotion => promotion !== null);
    return normalized.length > 0 ? ensureSingleFeatured(normalized) : seed();
  } catch {
    return seed();
  }
}

let promotions: Promotion[] = read();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(promotions));
  } catch {
    /* almacenamiento no disponible */
  }
}

function commit(next: Promotion[]): void {
  promotions = ensureSingleFeatured(next);
  persist();
  emit();
}

export function getPromotions(): Promotion[] {
  return promotions;
}

export function usePromotions(): Promotion[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getPromotions,
    getPromotions
  );
}

export function getPromotionById(id: string): Promotion | undefined {
  return promotions.find((promotion) => promotion.id === id);
}

export function createPromotion(promotion: Promotion): void {
  const normalized = normalisePromotion(promotion, promotions.length);
  if (!normalized) return;
  const position = promotions.reduce((max, item) => Math.max(max, item.position ?? 0), -1) + 1;
  const next = [{ ...normalized, position: promotion.position ?? position }, ...promotions];
  commit(next);
}

export function updatePromotion(promotion: Promotion): void {
  const normalized = normalisePromotion(promotion, promotion.position ?? 0);
  if (!normalized) return;
  const next = promotions.map((item) => (item.id === normalized.id ? normalized : item));
  if (normalized.featured) {
    commit(next.map((item) => ({ ...item, featured: item.id === normalized.id })));
    return;
  }
  commit(next);
}

export function deletePromotion(id: string): void {
  commit(promotions.filter((promotion) => promotion.id !== id).map((promotion, index) => ({
    ...promotion,
    position: index,
  })));
}

export function togglePromotionFeatured(id: string): void {
  const target = promotions.find((promotion) => promotion.id === id);
  if (!target) return;
  commit(
    promotions.map((promotion) => ({
      ...promotion,
      featured: promotion.id === id ? !target.featured : false,
    }))
  );
}

export function togglePromotionVisibility(id: string): void {
  commit(
    promotions.map((promotion) =>
      promotion.id === id ? { ...promotion, visible: promotion.visible === false } : promotion
    )
  );
}

export function movePromotion(id: string, direction: -1 | 1): void {
  const ordered = [...promotions].sort(
    (a, b) => (a.position ?? 0) - (b.position ?? 0)
  );
  const index = ordered.findIndex((promotion) => promotion.id === id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= ordered.length) return;
  [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
  commit(ordered.map((promotion, position) => ({ ...promotion, position })));
}

export function resetPromotions(): void {
  promotions = seed();
  persist();
  emit();
}

export { CATEGORY_ICON, CATEGORY_VISUAL };
