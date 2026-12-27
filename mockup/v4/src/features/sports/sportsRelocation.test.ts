import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { SportSession } from "../../types";
import {
  createGroupClassReservation,
  getSportsReservations,
  relocateGroupClassReservation,
} from "./sportsReservations";
import { getClientNotificationsForOwner } from "../notifications/clientNotifications";
import { buildNotifications } from "../../data/notifications";
import { resetSportsProfiles, updateSportsProfile } from "./sportsProfile";
import { resetSportLevels } from "./sportsLevels";

const FIXED_NOW = new Date(2026, 5, 15, 10, 0, 0);
const DATE = "2026-06-15";

function session(overrides: Partial<SportSession> & { id: string }): SportSession {
  return {
    templateId: `template-${overrides.id}`,
    sport: "padel",
    category: "Masculino",
    level: "Intermedio",
    date: DATE,
    start: "12:00",
    end: "12:50",
    durationMinutes: 50,
    court: "Pádel 1",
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

describe("reubicación de clases deportivas", () => {
  beforeEach(() => {
    resetSportsProfiles();
    resetSportLevels();
  });
  afterEach(() => {
    resetSportsProfiles();
    resetSportLevels();
  });

  it("mueve una reserva a otra clase futura del mismo deporte y notifica al cliente", () => {
    const owner = ownerId();
    const origin = session({ id: `origin-${owner}`, start: "12:00", end: "12:50" });
    const target = session({
      id: `target-${owner}`,
      date: "2026-06-17",
      start: "13:00",
      end: "13:50",
      court: "Pádel 2",
      category: "Masculino",
      level: "Intermedio",
    });

    const created = createGroupClassReservation(origin, owner, FIXED_NOW);
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const result = relocateGroupClassReservation({
      reservationId: created.reservation.id,
      fromSession: origin,
      toSession: target,
      monitorId: "emp10",
      now: FIXED_NOW,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const stored = getSportsReservations().find((item) => item.id === created.reservation.id);
    expect(stored?.sessionId).toBe(target.id);
    expect(stored?.date).toBe("2026-06-17");
    expect(stored?.start).toBe("13:00");
    expect(stored?.end).toBe("13:50");
    expect(stored?.court).toBe("Pádel 2");
    expect(stored?.title).toContain("Intermedio");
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
    const otherClientNotifications = buildNotifications(
      "client",
      [],
      undefined,
      ownerId(),
      notifications
    );
    expect(otherClientNotifications.some((item) => item.id === notifications[0].id)).toBe(false);
  });

  it("permite reubicar también clases de tenis", () => {
    const owner = ownerId();
    const origin = session({
      id: `origin-tennis-${owner}`,
      sport: "tennis",
      category: "Adultos",
      level: "Iniciación",
    });
    const target = session({
      id: `target-tennis-${owner}`,
      sport: "tennis",
      category: "Adultos",
      level: "Intermedio",
      date: "2026-06-16",
      start: "18:00",
      end: "19:00",
      durationMinutes: 60,
      court: "Tenis",
    });
    const created = createGroupClassReservation(origin, owner, FIXED_NOW);
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const result = relocateGroupClassReservation({
      reservationId: created.reservation.id,
      fromSession: origin,
      toSession: target,
      monitorId: "emp10",
      now: FIXED_NOW,
    });
    expect(result.ok).toBe(true);
  });

  it("rechaza destinos inválidos, pasados, completos o duplicados", () => {
    const owner = ownerId();
    const origin = session({ id: `origin-invalid-${owner}` });
    const created = createGroupClassReservation(origin, owner, FIXED_NOW);
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const started = session({ id: `started-${owner}`, start: "09:00", end: "09:50" });
    const otherSport = session({ id: `tennis-${owner}`, sport: "tennis", start: "13:00" });
    const cancelled = {
      ...session({ id: `cancelled-${owner}`, start: "13:00" }),
      cancelled: true,
    } as SportSession;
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
      now: FIXED_NOW,
    };

    expect(relocateGroupClassReservation({ ...base, toSession: started }).ok).toBe(false);
    expect(relocateGroupClassReservation({ ...base, toSession: otherSport }).ok).toBe(false);
    expect(relocateGroupClassReservation({ ...base, toSession: cancelled }).ok).toBe(false);
    expect(relocateGroupClassReservation({ ...base, toSession: duplicateTarget }).ok).toBe(false);
    expect(relocateGroupClassReservation({ ...base, toSession: fullTarget }).ok).toBe(false);
    expect(relocateGroupClassReservation({ ...base, toSession: origin }).ok).toBe(false);
    expect(
      relocateGroupClassReservation({
        ...base,
        monitorId: "emp2",
        toSession: session({ id: `other-monitor-${owner}`, start: "13:00" }),
      }).ok
    ).toBe(false);
  });

  it("no reubica a un cliente en una clase cuyo nivel no es compatible", () => {
    const owner = ownerId();
    updateSportsProfile(owner, "padel", { rating: 2.2, questionnaireDone: true });
    const origin = session({ id: `origin-level-${owner}`, level: "Intermedio" });
    const lowTarget = session({
      id: `low-target-${owner}`,
      date: "2026-06-16",
      level: "Principiante",
    });
    const created = createGroupClassReservation(origin, owner, FIXED_NOW);
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const blocked = relocateGroupClassReservation({
      reservationId: created.reservation.id,
      fromSession: origin,
      toSession: lowTarget,
      monitorId: "emp10",
      now: FIXED_NOW,
    });
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.message).toContain("supera");

    const okTarget = session({
      id: `ok-target-${owner}`,
      date: "2026-06-16",
      level: "Intermedio",
    });
    expect(
      relocateGroupClassReservation({
        reservationId: created.reservation.id,
        fromSession: origin,
        toSession: okTarget,
        monitorId: "emp10",
        now: FIXED_NOW,
      }).ok
    ).toBe(true);
  });
});
