import { beforeEach, describe, expect, it } from "vitest";
import {
  CURRENT_USER_ID,
  challengeAdminStatus,
  deleteCommunityAchievement,
  deleteCommunityChallenge,
  getChallengeParticipants,
  getCommunityChallenges,
  getCommunityActivity,
  getPointMovements,
  getUserPoints,
  joinCommunityChallenge,
  resetCommunityStore,
  saveCommunityAchievement,
  saveCommunityChallenge,
  setCommunityActivityVisibility,
  unlockCommunityAchievement,
  updateChallengeProgress,
  type CommunityAchievement,
} from "./communityStore";
import {
  DEFAULT_COMMUNITY_LEVELS,
  getLevelInfo,
  validateCommunityLevels,
} from "./communityLevels";

describe("comunidad administrable", () => {
  beforeEach(() => resetCommunityStore());

  it("calcula el nivel a partir de los umbrales configurados", () => {
    expect(getLevelInfo(0).level).toBe(1);
    expect(getLevelInfo(500).level).toBe(2);
    expect(getLevelInfo(1499).level).toBe(2);
    expect(getLevelInfo(1500).level).toBe(3);
    expect(validateCommunityLevels(DEFAULT_COMMUNITY_LEVELS)).toBeNull();
  });

  it("concede los puntos de un reto una sola vez", () => {
    const challenge = getCommunityChallenges().find((item) => item.id === "ch1")!;
    const before = getPointMovements().filter(
      (movement) => movement.userId === CURRENT_USER_ID && movement.sourceId === challenge.id
    ).length;
    updateChallengeProgress(challenge.id, CURRENT_USER_ID, challenge.goal);
    const afterFirst = getPointMovements().filter(
      (movement) => movement.userId === CURRENT_USER_ID && movement.sourceId === challenge.id
    ).length;
    updateChallengeProgress(challenge.id, CURRENT_USER_ID, challenge.goal);
    const afterSecond = getPointMovements().filter(
      (movement) => movement.userId === CURRENT_USER_ID && movement.sourceId === challenge.id
    ).length;
    expect(afterFirst).toBe(before + 1);
    expect(afterSecond).toBe(afterFirst);
    expect(getPointMovements().filter((movement) => movement.sourceId === challenge.id && movement.userId === CURRENT_USER_ID)).toHaveLength(1);
  });

  it("impide borrar retos con participantes y logros ya conseguidos", () => {
    const challenge = getCommunityChallenges()[0];
    expect(deleteCommunityChallenge(challenge.id).ok).toBe(false);

    const achievement: CommunityAchievement = {
      id: "test-achievement",
      name: "Logro temporal",
      description: "Prueba",
      icon: challenge.icon,
      unlocked: false,
      category: "Prueba",
      conditionType: "Prueba",
      conditionValue: 1,
      points: 10,
      active: true,
    };
    saveCommunityAchievement(achievement);
    unlockCommunityAchievement(achievement.id);
    expect(deleteCommunityAchievement(achievement.id).ok).toBe(false);
  });

  it("registra la moderación de actividad", () => {
    const firstActivity = getCommunityActivity()[0];
    expect(firstActivity).toBeDefined();
    setCommunityActivityVisibility(firstActivity.id, false);
    expect(getCommunityActivity()[0].visible).toBe(false);
  });

  it("permite unirse a un reto activo y refleja participantes", () => {
    const available = getCommunityChallenges().find((challenge) => challengeAdminStatus(challenge) === "active")!;
    joinCommunityChallenge(available.id);
    expect(getChallengeParticipants(available.id).some((participant) => participant.userId === CURRENT_USER_ID)).toBe(true);
    expect(getUserPoints(CURRENT_USER_ID)).toBeGreaterThan(0);
  });

  it("guarda retos con unidades personalizadas", () => {
    const base = getCommunityChallenges()[0];
    saveCommunityChallenge({
      ...base,
      id: "challenge-dominadas",
      name: "Concurso de dominadas",
      unit: " dominadas ",
    });
    expect(getCommunityChallenges().find((challenge) => challenge.id === "challenge-dominadas")?.unit).toBe("dominadas");
  });
});
