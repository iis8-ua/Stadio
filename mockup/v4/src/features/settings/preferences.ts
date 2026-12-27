import { useSyncExternalStore } from "react";

/**
 * Preferencias de personalización del usuario: idioma y unidades.
 * Se persisten en localStorage y afectan a cómo se muestran los datos.
 */
export type Language = "es" | "en";
export type WeightUnit = "kg" | "lb";
export type DistanceUnit = "km" | "mi";
export type LengthUnit = "cm" | "in";
export type DateFormat = "dd/mm/yyyy" | "dd-mm-yyyy" | "yyyy-mm-dd";
export type TimeFormat = "24h" | "12h";

export interface Preferences {
  language: Language;
  weightUnit: WeightUnit;
  distanceUnit: DistanceUnit;
  lengthUnit: LengthUnit;
  dateFormat: DateFormat;
  timeFormat: TimeFormat;
  timezone: string;
}

const STORAGE_KEY = "stadio.preferences";

const DEFAULTS: Preferences = {
  language: "es",
  weightUnit: "kg",
  distanceUnit: "km",
  lengthUnit: "cm",
  dateFormat: "dd/mm/yyyy",
  timeFormat: "24h",
  timezone: "Europe/Madrid",
};

function read(): Preferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Preferences>) };
  } catch {
    /* almacenamiento no disponible */
  }
  return { ...DEFAULTS };
}

let preferences: Preferences = read();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function persist(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    /* almacenamiento no disponible */
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getPreferences(): Preferences {
  return preferences;
}

export function updatePreferences(patch: Partial<Preferences>): void {
  preferences = { ...preferences, ...patch };
  persist();
  emit();
}

export function usePreferences(): Preferences {
  return useSyncExternalStore(subscribe, getPreferences, getPreferences);
}

/** Locale para formatear números y fechas según el idioma. */
export function localeOf(p: Preferences): string {
  if (p.language === "en") return "en-GB";
  return "es-ES";
}

const KG_TO_LB = 2.20462;
const KM_TO_MI = 0.621371;
const CM_TO_IN = 0.393701;

export function convertWeight(kg: number, p: Preferences): number {
  return p.weightUnit === "lb" ? kg * KG_TO_LB : kg;
}

export function convertLength(cm: number, p: Preferences): number {
  return p.lengthUnit === "in" ? cm * CM_TO_IN : cm;
}

export function convertDistance(km: number, p: Preferences): number {
  return p.distanceUnit === "mi" ? km * KM_TO_MI : km;
}

/** Inversas: de la unidad mostrada a la unidad base (kg/cm/km). */
export function toBaseWeight(value: number, p: Preferences): number {
  return p.weightUnit === "lb" ? value / KG_TO_LB : value;
}

export function toBaseLength(value: number, p: Preferences): number {
  return p.lengthUnit === "in" ? value / CM_TO_IN : value;
}

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/** Peso en la unidad elegida, p. ej. "84 kg" o "185,2 lb". */
export function formatWeight(kg: number, p: Preferences, decimals = 1): string {
  const value = round(convertWeight(kg, p), decimals);
  return `${value.toLocaleString(localeOf(p))} ${p.weightUnit}`;
}

/** Volumen (kg) en la unidad elegida y sin decimales. */
export function formatVolume(kg: number, p: Preferences): string {
  const value = Math.round(convertWeight(kg, p));
  return `${value.toLocaleString(localeOf(p))} ${p.weightUnit}`;
}

/** Longitud (cm) en la unidad elegida, p. ej. "88 cm" o "34,6 in". */
export function formatLength(cm: number, p: Preferences, decimals = 1): string {
  const value = round(convertLength(cm, p), decimals);
  return `${value.toLocaleString(localeOf(p))} ${p.lengthUnit}`;
}
