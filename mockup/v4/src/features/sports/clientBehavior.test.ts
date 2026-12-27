import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  adjustClientBehaviorScore,
  applyAttendanceBehaviorChange,
  BEHAVIOR_INITIAL_SCORE,
  behaviorLabelForScore,
  behaviorStatusForScore,
  formatBehaviorScore,
  getBehaviorProfile,
  resetClientBehavior,
} from "./clientBehavior";

describe("nota de comportamiento de clientes de pádel", () => {
  beforeEach(() => resetClientBehavior());
  afterEach(() => resetClientBehavior());

  it("cada cliente empieza con 5,0", () => {
    expect(BEHAVIOR_INITIAL_SCORE).toBe(5);
    expect(getBehaviorProfile("c1").score).toBe(5);
    expect(formatBehaviorScore(5)).toBe("5,0");
    expect(behaviorStatusForScore(5)).toBe("regular");
    expect(behaviorLabelForScore(5)).toBe("Regular");
  });

  it("clasifica la nota en excelente, bueno, regular y mal cliente", () => {
    expect(behaviorStatusForScore(9.2)).toBe("excellent");
    expect(behaviorStatusForScore(7.5)).toBe("good");
    expect(behaviorStatusForScore(5.5)).toBe("regular");
    expect(behaviorStatusForScore(3.4)).toBe("bad");
    expect(behaviorLabelForScore(9.2)).toBe("Excelente");
    expect(behaviorLabelForScore(7.5)).toBe("Buen cliente");
    expect(behaviorLabelForScore(3.4)).toBe("Mal cliente");
  });

  it("sube y baja la nota con cada asistencia y deshace el efecto al corregir", () => {
    const attended = applyAttendanceBehaviorChange({
      clientId: "c1",
      previousStatus: "pending",
      nextStatus: "attended",
      sessionId: "s1",
      sessionLabel: "Femenino · Iniciación · 22 dic 10:00",
    });
    expect(attended.ok).toBe(true);
    if (!attended.ok) return;
    expect(attended.profile.score).toBe(5.5);
    expect(attended.delta).toBe(0.5);
    expect(attended.profile.history[0]).toMatchObject({
      kind: "attendance",
      attendance: "attended",
      score: 5.5,
      delta: 0.5,
    });

    const absent = applyAttendanceBehaviorChange({
      clientId: "c1",
      previousStatus: "attended",
      nextStatus: "absent",
      sessionId: "s1",
    });
    expect(absent.ok).toBe(true);
    if (!absent.ok) return;
    expect(absent.profile.score).toBe(4.5);
    expect(absent.delta).toBe(-1);

    const cleared = applyAttendanceBehaviorChange({
      clientId: "c1",
      previousStatus: "absent",
      nextStatus: "pending",
      sessionId: "s1",
    });
    expect(cleared.ok).toBe(true);
    if (!cleared.ok) return;
    expect(cleared.profile.score).toBe(5);
    expect(cleared.delta).toBe(0.5);
  });

  it("respeta los límites 1,0 y 10,0", () => {
    expect(
      applyAttendanceBehaviorChange({
        clientId: "c2",
        previousStatus: "pending",
        nextStatus: "attended",
        sessionId: "s-limit",
      }).ok
    ).toBe(true);

    for (let index = 0; index < 100; index += 1) {
      adjustClientBehaviorScore({
        clientId: "c2",
        delta: 0.1,
        coachId: "emp10",
        coachName: "Álvaro Gil",
      });
    }
    expect(getBehaviorProfile("c2").score).toBe(10);
    const up = adjustClientBehaviorScore({
      clientId: "c2",
      delta: 0.1,
      coachId: "emp10",
      coachName: "Álvaro Gil",
    });
    expect(up.ok).toBe(false);

    for (let index = 0; index < 200; index += 1) {
      adjustClientBehaviorScore({
        clientId: "c2",
        delta: -0.1,
        coachId: "emp10",
        coachName: "Álvaro Gil",
      });
    }
    expect(getBehaviorProfile("c2").score).toBe(1);
    const down = adjustClientBehaviorScore({
      clientId: "c2",
      delta: -0.1,
      coachId: "emp10",
      coachName: "Álvaro Gil",
    });
    expect(down.ok).toBe(false);
  });

  it("permite al entrenador ajustar ±0,1 y registra entrenador y sesión", () => {
    const up = adjustClientBehaviorScore({
      clientId: "c2",
      delta: 0.1,
      coachId: "emp10",
      coachName: "Álvaro Gil",
      sessionId: "session-1",
      sessionLabel: "Masculino · Intermedio · 22 dic 16:00",
    });
    expect(up.ok).toBe(true);
    if (!up.ok) return;
    expect(up.profile.score).toBe(5.1);
    const entry = up.profile.history[up.profile.history.length - 1];
    expect(entry).toMatchObject({
      kind: "coach_adjustment",
      delta: 0.1,
      score: 5.1,
      coachId: "emp10",
      coachName: "Álvaro Gil",
      sessionId: "session-1",
      sessionLabel: "Masculino · Intermedio · 22 dic 16:00",
    });

    const down = adjustClientBehaviorScore({
      clientId: "c2",
      delta: -0.1,
      coachId: "emp10",
      coachName: "Álvaro Gil",
    });
    expect(down.ok).toBe(true);
    if (!down.ok) return;
    expect(down.profile.score).toBe(5);
  });

  it("rechaza pasos no válidos y mantiene clientes independientes", () => {
    expect(
      adjustClientBehaviorScore({
        clientId: "c3",
        delta: 0.05,
        coachId: "emp10",
        coachName: "Álvaro Gil",
      }).ok
    ).toBe(false);
    applyAttendanceBehaviorChange({
      clientId: "c3",
      previousStatus: "pending",
      nextStatus: "absent",
      sessionId: "s3",
    });
    expect(getBehaviorProfile("c3").score).toBe(4.5);
    expect(getBehaviorProfile("c4").score).toBe(5);
  });
});
