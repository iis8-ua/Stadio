import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  applySportsQuestionnaire,
  calculateQuestionnaireRating,
} from "./sportsRating";
import { resetSportsProfiles } from "./sportsProfile";

describe("cuestionario de nivel deportivo", () => {
  beforeEach(() => resetSportsProfiles());
  afterEach(() => resetSportsProfiles());

  it("calcula un nivel inicial orientativo desde el cuestionario", () => {
    expect(calculateQuestionnaireRating({})).toBe(0.5);
    expect(
      calculateQuestionnaireRating({
        experience: 3,
        frequency: 3,
        technique: 3,
        competition: 3,
      })
    ).toBe(3.5);
  });

  it("guarda el resultado del cuestionario en el perfil", () => {
    const profile = applySportsQuestionnaire("nuevo-cliente", "padel", {
      experience: 2,
      frequency: 1,
      technique: 1,
      competition: 0,
    });
    expect(profile.questionnaireDone).toBe(true);
    expect(profile.rating).toBe(1.5);
    expect(profile.history[profile.history.length - 1]).toMatchObject({
      kind: "questionnaire",
      rating: 1.5,
    });
  });
});
