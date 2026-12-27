import { addLocalDays, parseLocalDateKey, startOfLocalDay } from "../../utils/date";

export const CLASS_BOOKING_WINDOW_DAYS = 14;
export const CLASS_BOOKING_WINDOW_MESSAGE =
  "Solo se pueden reservar clases con un máximo de 2 semanas de antelación.";

/** Última fecha local en la que se puede reservar una clase de sala. */
export function getClassBookingLimit(now: Date = new Date()): Date {
  return addLocalDays(startOfLocalDay(now), CLASS_BOOKING_WINDOW_DAYS);
}

export function isClassDateWithinBookingWindow(
  dateKey: string,
  now: Date = new Date()
): boolean {
  return parseLocalDateKey(dateKey).getTime() <= getClassBookingLimit(now).getTime();
}
