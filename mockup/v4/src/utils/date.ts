/**
 * Utilidades de fecha en hora local.
 *
 * Se evita `toISOString()` para no desplazar el día por la conversión a UTC.
 */

export const MONTHS_LONG = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

export const MONTHS_SHORT = [
  "ene", "feb", "mar", "abr", "may", "jun",
  "jul", "ago", "sep", "oct", "nov", "dic",
];

export const WEEKDAYS_SHORT = ["L", "M", "X", "J", "V", "S", "D"];

export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/** Día natural en hora local, sin pasar por UTC. */
export function toLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

export function combineLocalDateTime(dateKey: string, time: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

export function endOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

export function addLocalDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** Redondea hacia abajo al minuto para permitir reservar el intervalo en curso. */
export function startOfLocalMinute(date: Date): Date {
  const next = new Date(date);
  next.setSeconds(0, 0);
  return next;
}

/** "2026-10-29" -> "29 oct 2026" */
export function formatDateShort(dateKey: string): string {
  if (!dateKey) return "";
  const date = parseLocalDateKey(dateKey);
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}

/** "2026-10-29" -> "29/10/2026" */
export function formatDateNumeric(dateKey: string): string {
  if (!dateKey) return "";
  const [year, month, day] = dateKey.split("-");
  return `${day}/${month}/${year}`;
}

/** "2026-10-29" -> "Jueves 29 octubre 2026" */
export function formatDateLong(dateKey: string): string {
  if (!dateKey) return "";
  const date = parseLocalDateKey(dateKey);
  const weekday = date.toLocaleDateString("es-ES", { weekday: "long" });
  const month = MONTHS_LONG[date.getMonth()].toLowerCase();
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${date.getDate()} ${month} ${date.getFullYear()}`;
}

/** Celdas de un mes con lunes como primer día. `null` son huecos. */
export function monthCells(year: number, month: number): (number | null)[] {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstOffset = (new Date(year, month, 1).getDay() + 6) % 7;
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstOffset; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) cells.push(day);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function isDateKeyInRange(dateKey: string, min?: string, max?: string): boolean {
  if (min && dateKey < min) return false;
  if (max && dateKey > max) return false;
  return true;
}
