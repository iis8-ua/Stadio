import { describe, expect, it } from "vitest";
import {
  getClassBookingLimit,
  isClassDateWithinBookingWindow,
} from "./classBookingWindow";

describe("ventana de reserva de clases de sala", () => {
  const now = new Date("2026-12-20T10:00:00");

  it("permite reservar hasta 14 días naturales desde hoy", () => {
    expect(getClassBookingLimit(now).toISOString()).toBe(
      new Date("2027-01-03T00:00:00").toISOString()
    );
    expect(isClassDateWithinBookingWindow("2026-12-20", now)).toBe(true);
    expect(isClassDateWithinBookingWindow("2027-01-03", now)).toBe(true);
  });

  it("bloquea las clases a partir de 15 días", () => {
    expect(isClassDateWithinBookingWindow("2027-01-04", now)).toBe(false);
  });
});
