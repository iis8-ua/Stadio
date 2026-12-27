import { beforeEach, describe, expect, it } from "vitest";
import {
  cancelAdminSportSession,
  saveAdminSportSession,
} from "./adminSportsStore";
import { getSportCourtBlocks } from "./sportsCourtBlocks";
import {
  createGroupClassReservation,
  getSportsReservations,
  getSportsReservationsForOwner,
  relocateGroupClassReservation,
} from "./sportsReservations";
import {
  getSlotAvailability,
  generateFacilitySlots,
} from "../facilities/availability";
import { getFacilityDefinition, getFacilityResource } from "../facilities/facilityConfig";
import { resetSportsProfiles, updateSportsProfile } from "./sportsProfile";
import { resetSportLevels } from "./sportsLevels";

const DATE = "2099-05-05";
const NOW = new Date(2099, 4, 5, 8, 0, 0);

describe("cancelación de clase deportiva y liberación de pista", () => {
  beforeEach(() => {
    resetSportsProfiles();
    resetSportLevels();
  });

  it("ocupa la pista con la clase publicada y la libera al cancelarla", () => {
    const session = saveAdminSportSession(
      {
        sport: "padel",
        category: "Masculino",
        level: "Intermedio",
        date: DATE,
        start: "10:00",
        end: "10:50",
        durationMinutes: 50,
        monitorId: "emp10",
        court: "Pádel 1",
        capacity: 4,
      }
    );

    const blocksBefore = getSportCourtBlocks(DATE, DATE);
    const block = blocksBefore.find((item) => item.sessionId === session.id);
    expect(block).toMatchObject({
      facilityType: "padel",
      resourceId: "padel-1",
      date: DATE,
      start: "10:00",
      end: "10:50",
    });

    const definition = getFacilityDefinition("padel");
    const resource = getFacilityResource("padel", "padel-1")!;
    const slot = generateFacilitySlots(definition, 60).find(
      (item) => item.start === "10:30"
    )!;
    const occupied = getSlotAvailability(
      definition,
      resource,
      DATE,
      slot,
      [],
      NOW,
      blocksBefore
    );
    expect(occupied.status).toBe("occupied");

    cancelAdminSportSession(session.id);
    const blocksAfter = getSportCourtBlocks(DATE, DATE);
    expect(blocksAfter.some((item) => item.sessionId === session.id)).toBe(false);
    const free = getSlotAvailability(
      definition,
      resource,
      DATE,
      slot,
      [],
      NOW,
      blocksAfter
    );
    expect(free.status).toBe("available");
  });

  it("mantiene la reserva del cliente hasta reubicarla y deja la sesión sin participantes", () => {
    const owner = "cancellation-owner";
    updateSportsProfile(owner, "padel", { rating: 2.2, questionnaireDone: true });
    const session = saveAdminSportSession({
      sport: "padel",
      category: "Masculino",
      level: "Intermedio",
      date: DATE,
      start: "11:00",
      end: "11:50",
      durationMinutes: 50,
      monitorId: "emp10",
      court: "Pádel 1",
      capacity: 4,
    });
    const created = createGroupClassReservation(session, owner, NOW);
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const before = getSportsReservations().filter(
      (item) => item.sessionId === session.id
    );
    expect(before).toHaveLength(1);

    const target = saveAdminSportSession({
      sport: "padel",
      category: "Masculino",
      level: "Intermedio",
      date: "2099-05-06",
      start: "11:00",
      end: "11:50",
      durationMinutes: 50,
      monitorId: "emp10",
      court: "Pádel 2",
      capacity: 4,
    });

    const relocated = relocateGroupClassReservation({
      reservationId: created.reservation.id,
      fromSession: session,
      toSession: target,
      monitorId: "emp10",
      now: NOW,
    });
    expect(relocated.ok).toBe(true);
    expect(
      getSportsReservationsForOwner(owner).find((item) => item.id === created.reservation.id)
        ?.sessionId
    ).toBe(target.id);
    expect(
      getSportsReservations().filter((item) => item.sessionId === session.id)
    ).toHaveLength(0);
  });
});
