import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getClientTrainingHistory,
  getRecordedTrainings,
  mergeTrainingHistory,
  resetRecordedTrainings,
  saveRecordedTraining,
  type SaveRecordedTrainingInput,
} from "./trainingLogs";
import {
  getClientMembership,
  setMembershipAddons,
} from "../membership/membershipStore";

function input(
  overrides: Partial<SaveRecordedTrainingInput> = {}
): SaveRecordedTrainingInput {
  return {
    clientId: "c5",
    trainerId: "emp7",
    routineId: "tr-w4",
    routineName: "Push Pull Legs",
    goal: "Hipertrofia",
    durationMinutes: 45,
    date: "2026-12-23",
    time: "18:30",
    exercises: [
      {
        exerciseId: "ex-bench",
        catalogId: "0025",
        name: "Press banca",
        muscle: "Pecho",
        notes: "Buenas sensaciones",
        setDetails: [
          { weight: 80, reps: 8 },
          { weight: 82.5, reps: 6 },
          { weight: 85, reps: 5 },
        ],
      },
    ],
    ...overrides,
  };
}

afterEach(() => {
  resetRecordedTrainings();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("registro de entrenamientos por el entrenador personal", () => {
  it("guarda series, pesos, notas y calcula volumen para un cliente PT asignado", () => {
    const result = saveRecordedTraining(input());
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.training).toMatchObject({
      clientId: "c5",
      trainerId: "emp7",
      trainerName: "Raúl Ortega",
      routineId: "tr-w4",
      routine: "Push Pull Legs",
      goal: "Hipertrofia",
      date: "2026-12-23",
      time: "18:30",
      duration: 45,
      volume: 1560,
      calories: 383,
    });
    expect(result.training.exercises).toEqual([
      {
        name: "Press banca",
        sets: 3,
        reps: "5-8",
        weight: 82.5,
        setDetails: [
          { weight: 80, reps: 8 },
          { weight: 82.5, reps: 6 },
          { weight: 85, reps: 5 },
        ],
        bodyPart: "Pecho",
        notes: "Buenas sensaciones",
        catalogId: "0025",
      },
    ]);

    expect(getRecordedTrainings()).toHaveLength(1);
    expect(getRecordedTrainings("c5")).toHaveLength(1);
    expect(getRecordedTrainings("c2")).toHaveLength(0);
  });

  it("mezcla los registros en el historial del cliente sin afectar a otros clientes", () => {
    saveRecordedTraining(input({ date: "2026-12-23", time: "18:30" }));
    saveRecordedTraining(
      input({
        date: "2026-12-22",
        time: "09:00",
        routineName: "Full Body",
        exercises: [
          {
            name: "Sentadilla",
            muscle: "Piernas",
            setDetails: [{ weight: 100, reps: 5 }],
          },
        ],
      })
    );

    const history = getClientTrainingHistory("c5");
    const recorded = history.filter((w) => w.id.startsWith("recorded-"));
    expect(recorded).toHaveLength(2);
    expect(recorded.map((w) => w.routine)).toEqual(["Full Body", "Push Pull Legs"]);
    expect(recorded[1].trainerName).toBe("Raúl Ortega");

    // El orden cronológico se mantiene en todo el historial.
    for (let i = 1; i < history.length; i++) {
      expect(
        `${history[i - 1].date}T${history[i - 1].time}` <=
          `${history[i].date}T${history[i].time}`
      ).toBe(true);
    }

    expect(
      getClientTrainingHistory("c2").some((w) => w.id.startsWith("recorded-"))
    ).toBe(false);
    expect(mergeTrainingHistory([], recorded)).toEqual(recorded);
  });

  it("solo permite registrar al entrenador personal asignado", () => {
    const notAssigned = saveRecordedTraining(input({ trainerId: "emp1" }));
    expect(notAssigned.ok).toBe(false);
    if (!notAssigned.ok) expect(notAssigned.message).toContain("asignado");

    // c2 tiene PT pero está asignado a emp1, no a emp7.
    const wrongClient = saveRecordedTraining(
      input({ clientId: "c2", trainerId: "emp7" })
    );
    expect(wrongClient.ok).toBe(false);
    if (!wrongClient.ok) expect(wrongClient.message).toContain("asignado");
    expect(getRecordedTrainings()).toHaveLength(0);
  });

  it("rechaza clientes sin complemento PT", () => {
    const original = getClientMembership("c5").addons;
    try {
      setMembershipAddons("c5", ["sct", "padel"]);
      const result = saveRecordedTraining(input());
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.message).toContain("Personal Trainer (PT)");
      expect(getRecordedTrainings("c5")).toHaveLength(0);
    } finally {
      setMembershipAddons("c5", original);
    }
  });

  it("rechaza clientes inactivos o inexistentes", () => {
    expect(saveRecordedTraining(input({ clientId: "c6" })).ok).toBe(false);
    const missing = saveRecordedTraining(input({ clientId: "no-existe" }));
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.message).toContain("no está disponible");
  });

  it("valida rutina, duración, ejercicios y series", () => {
    const noName = saveRecordedTraining(input({ routineName: "  " }));
    expect(noName.ok).toBe(false);
    if (!noName.ok) expect(noName.message).toContain("nombre");

    const badDuration = saveRecordedTraining(input({ durationMinutes: 0 }));
    expect(badDuration.ok).toBe(false);
    if (!badDuration.ok) expect(badDuration.message).toContain("duración");

    const noExercises = saveRecordedTraining(input({ exercises: [] }));
    expect(noExercises.ok).toBe(false);
    if (!noExercises.ok) expect(noExercises.message).toContain("ejercicio");

    const noSets = saveRecordedTraining(
      input({
        exercises: [{ name: "Press banca", setDetails: [] }],
      })
    );
    expect(noSets.ok).toBe(false);
    if (!noSets.ok) expect(noSets.message).toContain("serie");

    const noReps = saveRecordedTraining(
      input({
        exercises: [
          { name: "Press banca", setDetails: [{ weight: 80, reps: 0 }] },
        ],
      })
    );
    expect(noReps.ok).toBe(false);
    if (!noReps.ok) expect(noReps.message).toContain("repeticiones");

    const noExerciseName = saveRecordedTraining(
      input({
        exercises: [
          { name: "  ", setDetails: [{ weight: 80, reps: 8 }] },
        ],
      })
    );
    expect(noExerciseName.ok).toBe(false);
  });

  it("persiste los registros en localStorage y los recupera al recargar", async () => {
    const stored = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => stored.set(key, value),
        removeItem: (key: string) => stored.delete(key),
        clear: () => stored.clear(),
      },
    });
    vi.resetModules();

    const first = await import("./trainingLogs");
    expect(first.saveRecordedTraining(input()).ok).toBe(true);
    expect(stored.get("stadio.trainingLogs.v1")).toContain("Press banca");

    vi.resetModules();
    const reloaded = await import("./trainingLogs");
    const records = reloaded.getRecordedTrainings("c5");
    expect(records).toHaveLength(1);
    expect(records[0].trainerName).toBe("Raúl Ortega");
    expect(records[0].exercises[0].setDetails).toHaveLength(3);
  });
});
