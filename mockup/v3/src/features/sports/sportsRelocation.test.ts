import { describe, expect, it } from "vitest";
import type { SportSession } from "../../types";
import {
  createGroupClassReservation,
  getSportsReservations,
  relocateGroupClassReservation,
} from "./sportsReservations";
import {
  getClientNotificationsForOwner,
} from "../notifications/clientNotifications";
import { buildNotifications } from "../../data/notifications";

const FIXED_NOW = new Date(2026, 5, 15, 10, 0, 0);
const DATE = "2026-06-15";

function session(overrides: Partial<SportSession> & { id: string }): SportSession {
  return {
    templateId: `template-${overrides.id}`,
    sport: "padel",
    category: "Masculino",
    level: "Iniciación",
    date: DATE,
    start: "12:00",
    end: "12:50",
    durationMinutes: 50,
    court: "Pista 1",
    monitorId: "emp10",
    capacity: 4,
    price: 0,
    ...overrides,
  };
}

let counter = 0;
function ownerId(): string {
  counter += 1;
  return `relocation-owner-${Date.now()}-${counter}`;
}

describe("reubicación de clases de pádel", () => {
  it("mueve la reserva a una clase posterior con plazas y notifica al cliente", () => {
    const owner = ownerId();
    const origin = session({ id: `origin-${owner}`, start: "12:00", end: "12:50" });
    const target = session({
      id: `target-${owner}`,
      start: "13:00",
      end: "13:50",
      court: "Pista 2",
      category: "Masculino",
      level: "Medio",
    });

    const created = createGroupClassReservation(origin, owner, FIXED_NOW);
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const result = relocateGroupClassReservation({
      reservationId: created.reservation.id,
      fromSession: origin,
      toSession: target,
      monitorId: "emp10",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const stored = getSportsReservations().find((item) => item.id === created.reservation.id);
    expect(stored?.sessionId).toBe(target.id);
    expect(stored?.start).toBe("13:00");
    expect(stored?.end).toBe("13:50");
    expect(stored?.court).toBe("Pista 2");
    expect(stored?.title).toContain("Medio");
    expect(stored?.relocatedFrom?.sessionId).toBe(origin.id);

    const notifications = getClientNotificationsForOwner(owner);
    expect(notifications).toHaveLength(1);
    expect(notifications[0].title).toContain("reubicado");
    expect(notifications[0].detail).toContain("13:00");

    const clientNotifications = buildNotifications(
      "client",
      [],
      undefined,
      owner,
      notifications
    );
    expect(clientNotifications.some((item) => item.id === notifications[0].id)).toBe(true);
    const otherClientNotifications = buildNotifications("client", [], undefined, ownerId(), notifications);
    expect(otherClientNotifications.some((item) => item.id === notifications[0].id)).toBe(false);
  });

  it("rechaza destinos inválidos, completos o duplicados", () => {
    const owner = ownerId();
    const origin = session({ id: `origin-invalid-${owner}` });
    const created = createGroupClassReservation(origin, owner, FIXED_NOW);
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const earlier = session({ id: `earlier-${owner}`, start: "11:00", end: "11:50" });
    const otherSport = session({ id: `tennis-${owner}`, sport: "tennis", start: "13:00" });
    const otherDay = session({ id: `otherday-${owner}`, date: "2026-06-16", start: "13:00" });
    const duplicateTarget = session({ id: `dup-${owner}`, start: "13:00" });
    const duplicateReservation = createGroupClassReservation(duplicateTarget, owner, FIXED_NOW);
    expect(duplicateReservation.ok).toBe(true);
    const fullTarget = session({ id: `full-${owner}`, start: "14:00", capacity: 1 });
    const otherOwner = ownerId();
    const filler = createGroupClassReservation(fullTarget, otherOwner, FIXED_NOW);
    expect(filler.ok).toBe(true);

    const base = {
      reservationId: created.reservation.id,
      fromSession: origin,
      monitorId: "emp10",
    };

    expect(
      relocateGroupClassReservation({ ...base, toSession: earlier }).ok
    ).toBe(false);
    expect(
      relocateGroupClassReservation({ ...base, toSession: otherSport }).ok
    ).toBe(false);
    expect(
      relocateGroupClassReservation({ ...base, toSession: otherDay }).ok
    ).toBe(false);
    expect(
      relocateGroupClassReservation({ ...base, toSession: duplicateTarget }).ok
    ).toBe(false);
    expect(
      relocateGroupClassReservation({ ...base, toSession: fullTarget }).ok
    ).toBe(false);
    expect(
      relocateGroupClassReservation({ ...base, toSession: origin }).ok
    ).toBe(false);
    expect(
      relocateGroupClassReservation({
        ...base,
        monitorId: "emp2",
        toSession: session({ id: `other-monitor-${owner}`, start: "13:00" }),
      }).ok
    ).toBe(false);
  });
});
