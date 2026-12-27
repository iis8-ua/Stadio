import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  cancelTournamentRegistration,
  createTournament,
  deleteTournament,
  getTournamentById,
  getTournamentEntryCount,
  getTournamentRegistrations,
  registerForTournament,
  removeTournamentRegistration,
  resetTournaments,
  setTournamentStatus,
  updateTournament,
  type TournamentInput,
} from "./tournaments";
import { getSportsLevels } from "./sportsLevels";
import {
  getClientMembership,
  setMembershipAddons,
} from "../membership/membershipStore";

const NOW = new Date(2026, 5, 15, 10, 0, 0);

function padelLevel(name: string): string {
  const level = getSportsLevels("padel").find((item) => item.name === name);
  if (!level) throw new Error(`Nivel no encontrado: ${name}`);
  return level.id;
}

function tennisLevel(name: string): string {
  const level = getSportsLevels("tennis").find((item) => item.name === name);
  if (!level) throw new Error(`Nivel no encontrado: ${name}`);
  return level.id;
}

function input(overrides: Partial<TournamentInput> = {}): TournamentInput {
  return {
    name: "Torneo de prueba",
    description: "Torneo de prueba",
    sport: "padel",
    format: "individual",
    category: "Masculino",
    minLevelId: padelLevel("Intermedio"),
    date: "2026-06-25",
    startTime: "10:00",
    registrationDeadline: "2026-06-20",
    maxParticipants: 4,
    court: "Pádel 1",
    ...overrides,
  };
}

function create(overrides: Partial<TournamentInput> = {}) {
  const result = createTournament(input(overrides), {
    role: "admin",
    name: "Administración",
  });
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(result.error);
  return result.tournament;
}

describe("torneos", () => {
  beforeEach(() => resetTournaments());
  afterEach(() => resetTournaments());

  it("valida los datos del torneo", () => {
    expect(
      createTournament(input({ name: "" }), { role: "admin", name: "Admin" }).ok
    ).toBe(false);
    expect(
      createTournament(
        input({ registrationDeadline: "2026-06-30" }),
        { role: "admin", name: "Admin" }
      ).ok
    ).toBe(false);
    expect(
      createTournament(input({ maxParticipants: 0 }), {
        role: "admin",
        name: "Admin",
      }).ok
    ).toBe(false);
    expect(
      createTournament(input({ minLevelId: "nivel-inexistente" }), {
        role: "admin",
        name: "Admin",
      }).ok
    ).toBe(false);
  });

  it("crea, edita, cambia estado y elimina torneos sin inscripciones", () => {
    const tournament = create({ status: "draft" });
    expect(getTournamentById(tournament.id)?.status).toBe("draft");
    expect(getTournamentById(tournament.id)?.createdBy.role).toBe("admin");

    const updated = updateTournament(tournament.id, {
      ...input({ status: "published" }),
      name: "Torneo editado",
    });
    expect(updated.ok).toBe(true);
    expect(getTournamentById(tournament.id)?.name).toBe("Torneo editado");

    setTournamentStatus(tournament.id, "closed");
    expect(getTournamentById(tournament.id)?.status).toBe("closed");

    expect(deleteTournament(tournament.id).ok).toBe(true);
    expect(getTournamentById(tournament.id)).toBeUndefined();
  });

  it("solo inscribe a clientes con nivel suficiente y categoría compatible", () => {
    const masculine = create({ minLevelId: padelLevel("Intermedio") });
    const low = registerForTournament({
      tournamentId: masculine.id,
      playerId: "c1",
      now: NOW,
    });
    expect(low.ok).toBe(false);
    if (!low.ok) expect(low.message).toContain("nivel mínimo");

    const wrongCategory = registerForTournament({
      tournamentId: masculine.id,
      playerId: "c2",
      now: NOW,
    });
    expect(wrongCategory.ok).toBe(false);
    if (!wrongCategory.ok) expect(wrongCategory.message).toContain("hombres");

    const good = registerForTournament({
      tournamentId: masculine.id,
      playerId: "c5",
      now: NOW,
    });
    expect(good.ok).toBe(true);
    expect(getTournamentEntryCount(masculine.id)).toBe(1);

    const female = create({
      name: "Femenino",
      category: "Femenino",
      minLevelId: padelLevel("Iniciación"),
    });
    expect(
      registerForTournament({
        tournamentId: female.id,
        playerId: "c1",
        now: NOW,
      }).ok
    ).toBe(false);
    expect(
      registerForTournament({
        tournamentId: female.id,
        playerId: "c2",
        now: NOW,
      }).ok
    ).toBe(true);

    const needsAddon = create({
      name: "Femenino sin complemento",
      category: "Femenino",
      minLevelId: padelLevel("Iniciación"),
    });
    const withoutAddon = registerForTournament({
      tournamentId: needsAddon.id,
      playerId: "c7",
      now: NOW,
    });
    expect(withoutAddon.ok).toBe(false);
    if (!withoutAddon.ok) expect(withoutAddon.message).toContain("complemento de Pádel");
  });

  it("bloquea por duplicado, plazas, plazo y estado", () => {
    const tournament = create({
      maxParticipants: 1,
      minLevelId: padelLevel("Iniciación"),
    });
    const first = registerForTournament({
      tournamentId: tournament.id,
      playerId: "c1",
      now: NOW,
    });
    expect(first.ok).toBe(true);

    const duplicate = registerForTournament({
      tournamentId: tournament.id,
      playerId: "c1",
      now: NOW,
    });
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) expect(duplicate.message).toContain("Ya estás inscrito");

    const full = registerForTournament({
      tournamentId: tournament.id,
      playerId: "c5",
      now: NOW,
    });
    expect(full.ok).toBe(false);
    if (!full.ok) expect(full.message).toContain("plazas");

    const expired = create({
      name: "Pasado",
      registrationDeadline: "2026-06-10",
    });
    const late = registerForTournament({
      tournamentId: expired.id,
      playerId: "c5",
      now: NOW,
    });
    expect(late.ok).toBe(false);
    if (!late.ok) expect(late.message).toContain("plazo");

    const draft = create({ name: "Borrador", status: "draft" });
    expect(
      registerForTournament({
        tournamentId: draft.id,
        playerId: "c5",
        now: NOW,
      }).ok
    ).toBe(false);
  });

  it("valida dobles: pareja obligatoria, distinta y con nivel/categoría", () => {
    const doubles = create({
      name: "Dobles tenis",
      sport: "tennis",
      format: "doubles",
      category: "Adultos",
      minLevelId: tennisLevel("Iniciación"),
    });

    expect(
      registerForTournament({
        tournamentId: doubles.id,
        playerId: "c1",
        now: NOW,
      }).ok
    ).toBe(false);

    expect(
      registerForTournament({
        tournamentId: doubles.id,
        playerId: "c1",
        partnerId: "c1",
        now: NOW,
      }).ok
    ).toBe(false);

    const ok = registerForTournament({
      tournamentId: doubles.id,
      playerId: "c1",
      partnerId: "c5",
      now: NOW,
    });
    expect(ok.ok).toBe(true);
    const registration = getTournamentRegistrations(doubles.id)[0];
    expect(registration.partnerId).toBe("c5");

    const partnerWithoutTennis = registerForTournament({
      tournamentId: doubles.id,
      playerId: "c5",
      partnerId: "c4",
      now: NOW,
    });
    expect(partnerWithoutTennis.ok).toBe(false);

    const previousC2Addons = getClientMembership("c2").addons;
    setMembershipAddons("c2", [...previousC2Addons, "tennis"]);
    try {
      const partnerAlready = registerForTournament({
        tournamentId: doubles.id,
        playerId: "c2",
        partnerId: "c5",
        now: NOW,
      });
      expect(partnerAlready.ok).toBe(false);
      if (!partnerAlready.ok) expect(partnerAlready.message).toContain("pareja");
    } finally {
      setMembershipAddons("c2", previousC2Addons);
    }

    const withoutTennis = create({
      name: "Dobles sin complemento",
      sport: "tennis",
      format: "doubles",
      category: "Adultos",
      minLevelId: tennisLevel("Iniciación"),
    });
    const partnerNoAddon = registerForTournament({
      tournamentId: withoutTennis.id,
      playerId: "c1",
      partnerId: "c4",
      now: NOW,
    });
    expect(partnerNoAddon.ok).toBe(false);
    if (!partnerNoAddon.ok) expect(partnerNoAddon.message).toContain("complemento de Tenis");

    const highLevel = create({
      name: "Dobles alto",
      sport: "tennis",
      format: "doubles",
      category: "Adultos",
      minLevelId: tennisLevel("Intermedio"),
    });
    const lowPartner = registerForTournament({
      tournamentId: highLevel.id,
      playerId: "c5",
      partnerId: "c1",
      now: NOW,
    });
    expect(lowPartner.ok).toBe(false);
    if (!lowPartner.ok) expect(lowPartner.message).toContain("nivel");
  });

  it("permite cancelar inscripción antes del plazo y retirar desde gestión", () => {
    const tournament = create({ maxParticipants: 4 });
    const first = registerForTournament({
      tournamentId: tournament.id,
      playerId: "c5",
      now: NOW,
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    expect(deleteTournament(tournament.id).ok).toBe(false);
    expect(cancelTournamentRegistration(first.registration.id, NOW).ok).toBe(true);
    expect(getTournamentEntryCount(tournament.id)).toBe(0);

    const second = registerForTournament({
      tournamentId: tournament.id,
      playerId: "c5",
      now: NOW,
    });
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(
      cancelTournamentRegistration(second.registration.id, new Date(2026, 5, 21)).ok
    ).toBe(false);
    expect(removeTournamentRegistration(second.registration.id).ok).toBe(true);
  });
});
