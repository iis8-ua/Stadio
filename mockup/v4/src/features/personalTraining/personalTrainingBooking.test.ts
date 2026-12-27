import { describe, expect, it } from "vitest";
import type { Employee } from "../../types";
import { findEmployeeById } from "../../data/employees";
import {
  PERSONAL_SERVICES,
  confirmPersonalTrainingSession,
  createPersonalTrainingSession,
  getAvailableTrainersForSlot,
  getDayHourOptions,
  getTrainerDaySlots,
  getTrainerWorkingWindow,
  rejectPersonalTrainingSession,
} from "./personalTrainingBooking";
import { getStaffNotificationsForEmployee } from "../notifications/staffNotifications";
import { getClientNotificationsForOwner } from "../notifications/clientNotifications";
import { buildNotifications } from "../../data/notifications";

function fakeTrainer(overrides: Partial<Employee> = {}): Employee {
  return {
    id: "fake-trainer",
    name: "Entrenador Prueba",
    email: "entrenador@test.com",
    phone: "+34 600 000 000",
    sex: "Hombre",
    birthDate: "01/01/1990",
    address: "",
    city: "",
    postalCode: "",
    roles: ["personal"],
    schedule: "Lunes-Viernes 16:00-22:00",
    status: "Activo",
    classIds: [],
    initials: "EP",
    vacations: [],
    ...overrides,
  };
}

describe("reserva de entrenamiento personal y check-up", () => {
  it("genera franjas de 60 min para entrenamiento y de 30 min para check-up", () => {
    const trainer = fakeTrainer();
    const now = new Date("2026-06-15T10:00:00");

    const personalSlots = getTrainerDaySlots(trainer, "2026-06-15", "personal", [], now);
    expect(personalSlots.map((slot) => `${slot.start}-${slot.end}`)).toEqual([
      "16:00-17:00",
      "17:00-18:00",
      "18:00-19:00",
      "19:00-20:00",
      "20:00-21:00",
      "21:00-22:00",
    ]);

    const checkupSlots = getTrainerDaySlots(trainer, "2026-06-15", "checkup", [], now);
    expect(checkupSlots).toHaveLength(12);
    expect(checkupSlots[0]).toMatchObject({ start: "16:00", end: "16:30" });
    expect(checkupSlots[11]).toMatchObject({ start: "21:30", end: "22:00" });
    expect(PERSONAL_SERVICES.personal.durationMinutes).toBe(60);
    expect(PERSONAL_SERVICES.checkup.durationMinutes).toBe(30);
  });

  it("excluye vacaciones, días fuera de horario y horas pasadas", () => {
    const trainer = fakeTrainer({
      vacations: [{ id: "v", start: "2026-06-15", end: "2026-06-16" }],
    });
    expect(getTrainerWorkingWindow(trainer, "2026-06-15")).toBeNull();
    expect(getTrainerDaySlots(trainer, "2026-06-15", "personal")).toEqual([]);

    // Sábado no está dentro de Lunes-Viernes.
    expect(getTrainerWorkingWindow(trainer, "2026-06-20")).toBeNull();

    const noVacation = fakeTrainer();
    const lateNow = new Date("2026-06-15T18:30:00");
    const slots = getTrainerDaySlots(noVacation, "2026-06-15", "personal", [], lateNow);
    expect(slots.find((slot) => slot.start === "16:00")?.available).toBe(false);
    expect(slots.find((slot) => slot.start === "18:00")?.available).toBe(false);
    expect(slots.find((slot) => slot.start === "19:00")?.available).toBe(true);
  });

  it("ofrece todos los entrenadores libres para una hora sin asignar automáticamente", () => {
    const trainers = [
      fakeTrainer({ id: "t1", name: "Ana" }),
      fakeTrainer({ id: "t2", name: "Luis" }),
    ];
    const now = new Date("2026-06-16T10:00:00");
    const available = getAvailableTrainersForSlot(
      trainers,
      "2026-06-16",
      "16:00",
      "personal",
      [],
      now
    );
    expect(available.map((trainer) => trainer.id)).toEqual(["t1", "t2"]);

    const hours = getDayHourOptions(trainers, "2026-06-16", "checkup", [], now);
    expect(hours[0]).toMatchObject({
      start: "16:00",
      end: "16:30",
      availableTrainerIds: ["t1", "t2"],
    });
  });

  it("ocupa el hueco al reservar y respeta solapamientos entre 30 y 60 minutos", () => {
    const trainer = findEmployeeById("emp1");
    expect(trainer).toBeTruthy();
    const now = new Date("2026-06-17T10:00:00");
    const clientId = "client-pt-test-1";

    const personal = createPersonalTrainingSession({
      clientId,
      trainerId: "emp1",
      date: "2026-06-17",
      start: "16:00",
      service: "personal",
      now,
    });
    expect(personal.ok).toBe(true);
    if (!personal.ok) return;
    expect(personal.session.durationMinutes).toBe(60);
    expect(personal.session.end).toBe("17:00");
    expect(personal.session.status).toBe("pending");

    const slotsAfter = getTrainerDaySlots(
      trainer!,
      "2026-06-17",
      "checkup",
      [personal.session],
      now
    );
    expect(slotsAfter.find((slot) => slot.start === "16:00")?.available).toBe(false);
    expect(slotsAfter.find((slot) => slot.start === "16:30")?.available).toBe(false);
    expect(slotsAfter.find((slot) => slot.start === "17:00")?.available).toBe(true);

    const duplicate = createPersonalTrainingSession({
      clientId: "client-pt-test-2",
      trainerId: "emp1",
      date: "2026-06-17",
      start: "16:00",
      service: "checkup",
      now,
    });
    expect(duplicate.ok).toBe(false);
  });

  it("crea un check-up de 30 minutos y evita doble reserva del mismo cliente", () => {
    const now = new Date("2026-06-18T10:00:00");
    const clientId = "client-pt-test-3";
    const checkup = createPersonalTrainingSession({
      clientId,
      trainerId: "emp1",
      date: "2026-06-18",
      start: "16:00",
      service: "checkup",
      now,
    });
    expect(checkup.ok).toBe(true);
    if (!checkup.ok) return;
    expect(checkup.session.durationMinutes).toBe(30);
    expect(checkup.session.end).toBe("16:30");

    const overlapping = createPersonalTrainingSession({
      clientId,
      trainerId: "emp7",
      date: "2026-06-18",
      start: "16:00",
      service: "personal",
      now,
    });
    expect(overlapping.ok).toBe(false);

    const nonTrainer = createPersonalTrainingSession({
      clientId: "client-pt-test-4",
      trainerId: "emp10",
      date: "2026-06-18",
      start: "18:00",
      service: "personal",
      now,
    });
    expect(nonTrainer.ok).toBe(false);
  });

  it("genera una notificación para el entrenador al recibir una reserva", () => {
    const now = new Date("2026-06-19T10:00:00");
    const created = createPersonalTrainingSession({
      clientId: "client-pt-test-5",
      trainerId: "emp1",
      date: "2026-06-19",
      start: "16:00",
      service: "personal",
      now,
    });
    expect(created.ok).toBe(true);

    const trainerNotifications = getStaffNotificationsForEmployee("emp1");
    expect(
      trainerNotifications.some(
        (notification) =>
          notification.kind === "personal_session" &&
          notification.detail.includes("60 minutos")
      )
    ).toBe(true);

    const visibleForTrainer = buildNotifications(
      "trainer",
      [],
      undefined,
      null,
      [],
      "personal",
      trainerNotifications,
      "emp1"
    );
    expect(
      visibleForTrainer.some((item) =>
        item.title.includes("Nueva solicitud de entrenamiento personal")
      )
    ).toBe(true);

    const visibleForOtherTrainer = buildNotifications(
      "trainer",
      [],
      undefined,
      null,
      [],
      "personal",
      trainerNotifications,
      "emp7"
    );
    expect(
      visibleForOtherTrainer.some((item) =>
        item.title.includes("Nueva solicitud de entrenamiento personal")
      )
    ).toBe(false);
  });

  it("el entrenador confirma o rechaza solicitudes y avisa al cliente", () => {
    const now = new Date("2026-06-22T09:00:00");
    const owner = "client-pt-approval-1";
    const created = createPersonalTrainingSession({
      clientId: owner,
      trainerId: "emp7",
      date: "2026-06-22",
      start: "11:00",
      service: "personal",
      now,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.session.status).toBe("pending");

    const wrongTrainer = confirmPersonalTrainingSession(created.session.id, "emp1");
    expect(wrongTrainer.ok).toBe(false);

    const confirmed = confirmPersonalTrainingSession(created.session.id, "emp7");
    expect(confirmed.ok).toBe(true);
    if (!confirmed.ok) return;
    expect(confirmed.session.status).toBe("confirmed");
    expect(confirmed.notification.kind).toBe("personal_training_status");
    expect(confirmed.notification.title).toContain("confirmado");

    const visibleNotifications = getClientNotificationsForOwner(owner);
    expect(visibleNotifications.some((item) => item.title.includes("confirmado"))).toBe(true);

    const respondedAgain = rejectPersonalTrainingSession(created.session.id, "emp7");
    expect(respondedAgain.ok).toBe(false);

    const rejectedOwner = "client-pt-approval-2";
    const rejectedRequest = createPersonalTrainingSession({
      clientId: rejectedOwner,
      trainerId: "emp7",
      date: "2026-06-22",
      start: "12:00",
      service: "checkup",
      now,
    });
    expect(rejectedRequest.ok).toBe(true);
    if (!rejectedRequest.ok) return;

    const rejected = rejectPersonalTrainingSession(
      rejectedRequest.session.id,
      "emp7",
      "Sin disponibilidad"
    );
    expect(rejected.ok).toBe(true);
    if (!rejected.ok) return;
    expect(rejected.session.status).toBe("rejected");
    expect(rejected.session.rejectionReason).toBe("Sin disponibilidad");
    expect(rejected.notification.title).toContain("rechazado");
    expect(rejected.notification.detail).toContain("Sin disponibilidad");

    const replacement = createPersonalTrainingSession({
      clientId: "client-pt-approval-3",
      trainerId: "emp7",
      date: "2026-06-22",
      start: "12:00",
      service: "checkup",
      now,
    });
    expect(replacement.ok).toBe(true);
  });
});
