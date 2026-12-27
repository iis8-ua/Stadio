import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  generateTournamentBracket,
  getTournamentById,
  getTournamentChampionRegistrationId,
  getTournamentMatches,
  recordTournamentMatchResult,
  registerForTournament,
  resetTournaments,
  cancelTournamentRegistration,
  updateTournament,
  createTournament,
  getTournamentEntryCount,
  getTournamentRegistrations,
  type TournamentInput,
} from "./tournaments";
import { getSportsLevels } from "./sportsLevels";
import {
  getClientMembership,
  setMembershipAddons,
} from "../membership/membershipStore";
import type { MembershipAddonId } from "../membership/membershipConfig";

const NOW = new Date(2026, 5, 15, 10, 0, 0);
const PLAYERS = ["c1", "c2", "c3", "c4", "c5"];
let savedMemberships: { id: string; addons: MembershipAddonId[] }[] = [];

function padelIniciacion(): string {
  const level = getSportsLevels("padel").find((item) => item.name === "Iniciación");
  if (!level) throw new Error("Nivel no encontrado");
  return level.id;
}

function input(overrides: Partial<TournamentInput> = {}): TournamentInput {
  return {
    name: "Torneo cuadro",
    sport: "padel",
    format: "individual",
    category: "Mixto",
    minLevelId: padelIniciacion(),
    date: "2026-06-25",
    startTime: "10:00",
    registrationDeadline: "2026-06-20",
    maxParticipants: 8,
    ...overrides,
  };
}

function createOpenTournament(overrides: Partial<TournamentInput> = {}) {
  const result = createTournament(input(overrides), {
    role: "admin",
    name: "Administración",
  });
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(result.error);
  return result.tournament;
}

function registerPlayers(tournamentId: string, players: string[]) {
  for (const playerId of players) {
    const result = registerForTournament({
      tournamentId,
      playerId,
      now: NOW,
    });
    expect(result.ok).toBe(true);
  }
}

function generate(
  tournamentId: string,
  actor = { role: "admin" as const },
  shuffle = false
) {
  const result = generateTournamentBracket(tournamentId, actor, { shuffle });
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(result.error);
  return result.matches;
}

function sets(a: number, b: number, c: number, d: number) {
  return [
    { a, b },
    { a: c, b: d },
  ];
}

beforeEach(() => {
  resetTournaments();
  savedMemberships = PLAYERS.map((id) => ({
    id,
    addons: getClientMembership(id).addons,
  }));
  for (const id of PLAYERS) {
    const addons = getClientMembership(id).addons;
    if (!addons.includes("padel")) {
      setMembershipAddons(id, [...addons, "padel"]);
    }
  }
});

afterEach(() => {
  for (const { id, addons } of savedMemberships) {
    setMembershipAddons(id, addons);
  }
  resetTournaments();
});

describe("cuadro de eliminatorias y resultados", () => {
  it("genera un cuadro de 4 y avanza automáticamente al ganador hasta la final", () => {
    const tournament = createOpenTournament();
    registerPlayers(tournament.id, PLAYERS.slice(0, 4));
    const matches = generate(tournament.id);
    expect(matches).toHaveLength(3);
    const round0 = matches.filter((match) => match.round === 0);
    expect(round0).toHaveLength(2);
    expect(round0.every((match) => match.status === "ready")).toBe(true);
    const final = matches.find((match) => match.round === 1)!;
    expect(final.status).toBe("pending");

    const semi0 = round0[0];
    const result0 = recordTournamentMatchResult({
      matchId: semi0.id,
      sets: sets(6, 4, 6, 3),
      actor: { role: "admin" },
    });
    expect(result0.ok).toBe(true);
    if (!result0.ok) return;
    expect(result0.winnerRegistrationId).toBe(semi0.homeRegistrationId);
    const pendingFinal = getTournamentMatches(tournament.id).find(
      (match) => match.round === 1
    )!;
    expect(pendingFinal.homeRegistrationId).toBe(semi0.homeRegistrationId);
    expect(pendingFinal.status).toBe("pending");

    const semi1 = round0[1];
    expect(
      recordTournamentMatchResult({
        matchId: semi1.id,
        sets: sets(4, 6, 3, 6),
        actor: { role: "admin" },
      }).ok
    ).toBe(true);
    const readyFinal = getTournamentMatches(tournament.id).find(
      (match) => match.round === 1
    )!;
    expect(readyFinal.status).toBe("ready");
    expect(readyFinal.homeRegistrationId).toBe(semi0.homeRegistrationId);
    expect(readyFinal.awayRegistrationId).toBe(semi1.awayRegistrationId);

    const finalResult = recordTournamentMatchResult({
      matchId: readyFinal.id,
      sets: sets(6, 4, 3, 6),
      actor: { role: "admin" },
    });
    expect(finalResult.ok).toBe(false);

    const finalWin = recordTournamentMatchResult({
      matchId: readyFinal.id,
      sets: [
        { a: 6, b: 4 },
        { a: 3, b: 6 },
        { a: 7, b: 6 },
      ],
      actor: { role: "admin" },
    });
    expect(finalWin.ok).toBe(true);
    expect(getTournamentChampionRegistrationId(tournament.id)).toBe(
      readyFinal.homeRegistrationId
    );
    expect(getTournamentById(tournament.id)?.status).toBe("finished");
  });

  it("resuelve byes automáticamente con 3 inscritos", () => {
    const tournament = createOpenTournament();
    registerPlayers(tournament.id, PLAYERS.slice(0, 3));
    const matches = generate(tournament.id);
    expect(matches).toHaveLength(3);
    const round0 = matches.filter((match) => match.round === 0);
    expect(round0[0].status).toBe("ready");
    expect(round0[1].status).toBe("bye");
    const byeWinner = round0[1].winnerRegistrationId;
    expect(byeWinner).toBeTruthy();
    const final = matches.find((match) => match.round === 1)!;
    expect(final.awayRegistrationId ?? final.homeRegistrationId).toBe(byeWinner);
    expect(final.status).toBe("pending");

    const semi = round0[0];
    expect(
      recordTournamentMatchResult({
        matchId: semi.id,
        sets: sets(6, 2, 6, 2),
        actor: { role: "admin" },
      }).ok
    ).toBe(true);
    const readyFinal = getTournamentMatches(tournament.id).find(
      (match) => match.round === 1
    )!;
    expect(readyFinal.status).toBe("ready");
  });

  it("genera cuadro de 8 con 5 inscritos y propaga los byes", () => {
    const tournament = createOpenTournament();
    registerPlayers(tournament.id, PLAYERS);
    const matches = generate(tournament.id);
    expect(matches).toHaveLength(7);
    expect(Math.max(...matches.map((match) => match.round))).toBe(2);
    const round0 = matches
      .filter((match) => match.round === 0)
      .sort((a, b) => a.matchIndex - b.matchIndex);
    expect(round0[0].status).toBe("ready");
    expect(round0[1].status).toBe("ready");
    expect(round0[2].status).toBe("bye");
    expect(round0[2].winnerRegistrationId).toBeTruthy();
    expect(round0[3].status).toBe("bye");
    expect(round0[3].winnerRegistrationId).toBeUndefined();

    const round1 = matches
      .filter((match) => match.round === 1)
      .sort((a, b) => a.matchIndex - b.matchIndex);
    expect(round1[0].status).toBe("pending");
    expect(round1[1].status).toBe("bye");
    expect(round1[1].winnerRegistrationId).toBe(round0[2].winnerRegistrationId);
  });

  it("al corregir un resultado y cambiar el ganador reinicia los cruces posteriores", () => {
    const tournament = createOpenTournament();
    registerPlayers(tournament.id, PLAYERS.slice(0, 4));
    const matches = generate(tournament.id);
    const semi0 = matches.find((m) => m.round === 0 && m.matchIndex === 0)!;
    const semi1 = matches.find((m) => m.round === 0 && m.matchIndex === 1)!;

    recordTournamentMatchResult({
      matchId: semi0.id,
      sets: sets(6, 1, 6, 1),
      actor: { role: "admin" },
    });
    recordTournamentMatchResult({
      matchId: semi1.id,
      sets: sets(6, 2, 6, 2),
      actor: { role: "admin" },
    });
    const final = getTournamentMatches(tournament.id).find((m) => m.round === 1)!;
    recordTournamentMatchResult({
      matchId: final.id,
      sets: sets(6, 3, 6, 3),
      actor: { role: "admin" },
    });
    expect(getTournamentById(tournament.id)?.status).toBe("finished");

    const changed = recordTournamentMatchResult({
      matchId: semi0.id,
      sets: sets(2, 6, 3, 6),
      actor: { role: "admin" },
    });
    expect(changed.ok).toBe(true);
    if (!changed.ok) return;
    expect(changed.resetDownstream).toBe(true);
    const updatedFinal = getTournamentMatches(tournament.id).find(
      (m) => m.round === 1
    )!;
    expect(updatedFinal.status).toBe("ready");
    expect(updatedFinal.sets).toBeUndefined();
    expect(updatedFinal.winnerRegistrationId).toBeUndefined();
    expect(updatedFinal.homeRegistrationId).toBe(semi0.awayRegistrationId);
    expect(getTournamentById(tournament.id)?.status).toBe("closed");
  });

  it("solo admin y el monitor del deporte pueden gestionar el cuadro y resultados", () => {
    const padelTournament = createOpenTournament();
    registerPlayers(padelTournament.id, PLAYERS.slice(0, 2));
    const allowed = generateTournamentBracket(
      padelTournament.id,
      { role: "trainer", employeeId: "emp10" },
      { shuffle: false }
    );
    expect(allowed.ok).toBe(true);

    expect(
      generateTournamentBracket(
        padelTournament.id,
        { role: "trainer", employeeId: "emp7" },
        { shuffle: false }
      ).ok
    ).toBe(false);

    const matches = getTournamentMatches(padelTournament.id);
    const semi = matches.find((m) => m.round === 0 && m.status === "ready")!;
    expect(
      recordTournamentMatchResult({
        matchId: semi.id,
        sets: sets(6, 4, 6, 4),
        actor: { role: "trainer", employeeId: "emp7" },
      }).ok
    ).toBe(false);
    expect(
      recordTournamentMatchResult({
        matchId: semi.id,
        sets: sets(6, 4, 6, 4),
        actor: { role: "trainer", employeeId: "emp10" },
      }).ok
    ).toBe(true);
  });

  it("bloquea inscripciones, bajas y cambios estructurales al generar el cuadro", () => {
    const tournament = createOpenTournament();
    expect(
      generateTournamentBracket(tournament.id, { role: "admin" }, { shuffle: false }).ok
    ).toBe(false);
    registerPlayers(tournament.id, PLAYERS.slice(0, 2));
    expect(
      generateTournamentBracket(tournament.id, { role: "admin" }, { shuffle: false }).ok
    ).toBe(true);

    expect(
      registerForTournament({
        tournamentId: tournament.id,
        playerId: "c3",
        now: NOW,
      }).ok
    ).toBe(false);

    const registration = getTournamentRegistrations(tournament.id)[0];
    expect(cancelTournamentRegistration(registration.id, NOW).ok).toBe(false);
    expect(
      updateTournament(tournament.id, input({ format: "doubles" })).ok
    ).toBe(false);
    expect(
      updateTournament(tournament.id, input({ name: "Nombre editado" })).ok
    ).toBe(true);
    expect(getTournamentEntryCount(tournament.id)).toBe(2);
  });
});
