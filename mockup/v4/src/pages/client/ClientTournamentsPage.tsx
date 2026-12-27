import { useMemo, useState } from "react";
import {
  CalendarDays,
  Clock,
  MapPin,
  Trophy,
  Users,
} from "lucide-react";
import { BackButton } from "../../components/BackButton";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { Confirmation } from "../../components/Confirmation";
import { EmptyState } from "../../components/EmptyState";
import { Input } from "../../components/Input";
import { Modal } from "../../components/Modal";
import { ProfileAvatar } from "../../components/ProfileAvatar";
import { TournamentBracketPanel } from "../../components/sports/TournamentBracketPanel";
import { clients } from "../../data/users";
import { useCurrentClient } from "../../features/auth/useCurrentClient";
import {
  useClientMembership,
  useMemberships,
} from "../../features/membership/membershipStore";
import { SPORT_INFO } from "../../features/sports/sportsConfig";
import { toLocalDateKey } from "../../utils/date";
import {
  formatSportRating,
} from "../../features/sports/sportsLevels";
import {
  TOURNAMENT_DATE_STATUS_LABELS,
  TOURNAMENT_FORMAT_LABELS,
  cancelTournamentRegistration,
  canRegisterForTournament,
  getTournamentDateStatus,
  getTournamentEntryCount,
  getTournamentMinLevel,
  hasTournamentBracket,
  registerForTournament,
  useTournamentsState,
  type Tournament,
  type TournamentRegistration,
} from "../../features/sports/tournaments";
import { useToast } from "../../hooks/useToast";
import type { SportType } from "../../types";

const DATE_STATUS_VARIANTS: Record<
  ReturnType<typeof getTournamentDateStatus>,
  "neutral" | "success" | "warning" | "error" | "info"
> = {
  draft: "neutral",
  open: "success",
  full: "warning",
  deadline_passed: "warning",
  closed: "warning",
  finished: "info",
};

function clientName(id: string): string {
  return clients.find((item) => item.id === id)?.name ?? "Cliente";
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function ClientTournamentsPage() {
  const { notify } = useToast();
  const client = useCurrentClient();
  const membership = useClientMembership(client.id);
  const memberships = useMemberships();
  const { tournaments, registrations, matches } = useTournamentsState();
  const [now] = useState(() => new Date());

  const visibleSports = useMemo<SportType[]>(
    () => [
      ...(membership.addons.includes("padel") ? (["padel"] as SportType[]) : []),
      ...(membership.addons.includes("tennis") ? (["tennis"] as SportType[]) : []),
    ],
    [membership.addons]
  );

  const visible = useMemo(
    () =>
      tournaments
        .filter(
          (tournament) =>
            tournament.status !== "draft" &&
            visibleSports.includes(tournament.sport)
        )
        .sort(
          (a, b) =>
            a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
        ),
    [tournaments, visibleSports]
  );

  const [partnerTournament, setPartnerTournament] = useState<Tournament | null>(null);
  const [partnerId, setPartnerId] = useState("");
  const [partnerQuery, setPartnerQuery] = useState("");
  const [partnerError, setPartnerError] = useState("");
  const [cancelTarget, setCancelTarget] = useState<TournamentRegistration | null>(null);
  const [bracketViewingId, setBracketViewingId] = useState<string | null>(null);

  const otherClients = useMemo(
    () =>
      clients.filter(
        (item) => item.id !== client.id && item.status === "active"
      ),
    [client.id]
  );

  const partnerCandidates = useMemo(() => {
    if (!partnerTournament) return [];
    const addon = partnerTournament.sport;
    const query = normalizeText(partnerQuery.trim());
    return otherClients
      .filter((item) => (memberships[item.id] ?? []).includes(addon))
      .filter(
        (item) =>
          query.length > 0 &&
          (normalizeText(item.name).includes(query) ||
            normalizeText(item.email).includes(query))
      )
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
  }, [partnerTournament, otherClients, memberships, partnerQuery]);

  const openPartnerModal = (tournament: Tournament) => {
    setPartnerTournament(tournament);
    setPartnerId("");
    setPartnerQuery("");
    setPartnerError("");
  };

  const closePartnerModal = () => {
    setPartnerTournament(null);
    setPartnerId("");
    setPartnerQuery("");
    setPartnerError("");
  };

  const registerIndividual = (tournament: Tournament) => {
    const result = registerForTournament({
      tournamentId: tournament.id,
      playerId: client.id,
      now: new Date(),
    });
    if (!result.ok) {
      notify(result.message, "warning");
      return;
    }
    notify("Inscripción confirmada", "success");
  };

  const confirmPartnerRegistration = () => {
    if (!partnerTournament) return;
    if (!partnerId) {
      setPartnerError("Selecciona una pareja de la lista de resultados.");
      return;
    }
    const result = registerForTournament({
      tournamentId: partnerTournament.id,
      playerId: client.id,
      partnerId,
      now: new Date(),
    });
    if (!result.ok) {
      setPartnerError(result.message);
      return;
    }
    notify("Inscripción confirmada", "success");
    closePartnerModal();
  };

  const confirmCancel = () => {
    if (!cancelTarget) return;
    const result = cancelTournamentRegistration(cancelTarget.id, new Date());
    if (!result.ok) {
      notify(result.message, "warning");
      setCancelTarget(null);
      return;
    }
    notify("Inscripción cancelada", "info");
    setCancelTarget(null);
  };

  return (
    <div className="space-y-5">
      <BackButton />

      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
          Torneos
        </h1>
        <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
          Consulta los torneos del club e inscríbete si cumples el nivel mínimo y la
          categoría.
        </p>
      </div>

      {visibleSports.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              title="Sin torneos disponibles"
              message="Los torneos solo están disponibles para clientes con el complemento de Pádel o Tenis en su tipo de socio."
            />
          </CardBody>
        </Card>
      ) : visible.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              title="Todavía no hay torneos publicados"
              message="Cuando el club publique un torneo de tus deportes aparecerá aquí."
            />
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-4">
          {visible.map((tournament) => {
            const registrationsForTournament = registrations.filter(
              (registration) => registration.tournamentId === tournament.id
            );
            const entries = getTournamentEntryCount(
              tournament.id,
              registrations
            );
            const myRegistration = registrationsForTournament.find(
              (registration) =>
                registration.playerId === client.id ||
                registration.partnerId === client.id
            );
            const dateStatus = getTournamentDateStatus(
              tournament,
              registrations,
              now
            );
            const minLevel = getTournamentMinLevel(tournament);
            const baseCheck = canRegisterForTournament({
              tournamentId: tournament.id,
              playerId: client.id,
              now,
            });
            const needsPartner =
              tournament.format === "doubles" &&
              !baseCheck.ok &&
              baseCheck.message ===
                "Selecciona una pareja para el torneo de dobles.";
            const eligible = tournament.format === "individual" ? baseCheck.ok : needsPartner;
            const deadlinePassed =
              toLocalDateKey(now) > tournament.registrationDeadline ||
              tournament.status === "finished";
            const ineligibleReason =
              !myRegistration && !eligible
                ? baseCheck.ok
                  ? ""
                  : baseCheck.message
                : "";

            return (
              <Card key={tournament.id}>
                <CardHeader
                  title={tournament.name}
                  subtitle={`${SPORT_INFO[tournament.sport].name} · ${
                    TOURNAMENT_FORMAT_LABELS[tournament.format]
                  } · ${tournament.category}`}
                  action={
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <Badge variant={DATE_STATUS_VARIANTS[dateStatus]}>
                        {TOURNAMENT_DATE_STATUS_LABELS[dateStatus]}
                      </Badge>
                      {myRegistration && (
                        <Badge variant="success" dot>
                          Inscrito/a
                        </Badge>
                      )}
                      {hasTournamentBracket(tournament.id, matches) && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setBracketViewingId(tournament.id)}
                        >
                          <Trophy size={13} /> Ver cuadro
                        </Button>
                      )}
                    </div>
                  }
                />
                <CardBody className="space-y-3">
                  {tournament.description && (
                    <p className="text-sm text-stadio-gray-dark dark:text-white/60">
                      {tournament.description}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-stadio-gray dark:text-white/55">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays size={13} /> {tournament.date}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock size={13} /> {tournament.startTime}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users size={13} /> {entries}/{tournament.maxParticipants}{" "}
                      {tournament.format === "doubles" ? "parejas" : "jugadores"}
                    </span>
                    <span>
                      Límite de inscripción: {tournament.registrationDeadline}
                    </span>
                    <span>
                      Nivel mínimo:{" "}
                      {minLevel
                        ? `${minLevel.name} (${formatSportRating(minLevel.minRating)}–${formatSportRating(minLevel.maxRating)})`
                        : "No configurado"}
                    </span>
                    {tournament.court && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={13} /> {tournament.court}
                      </span>
                    )}
                  </div>

                  {myRegistration ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-green-100 bg-stadio-green-bg/60 p-3 dark:border-green-900/40 dark:bg-green-950/20">
                      <div>
                        <p className="text-xs font-bold text-stadio-green dark:text-green-300">
                          Estás inscrito/a en este torneo
                        </p>
                      </div>
                      {!deadlinePassed && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setCancelTarget(myRegistration)}
                        >
                          Cancelar inscripción
                        </Button>
                      )}
                    </div>
                  ) : eligible ? (
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        onClick={() =>
                          tournament.format === "individual"
                            ? registerIndividual(tournament)
                            : openPartnerModal(tournament)
                        }
                      >
                        Inscribirse
                      </Button>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-amber-200 bg-stadio-amber-bg px-3 py-2 text-xs font-semibold text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">
                      {ineligibleReason || "No puedes inscribirte en este torneo."}
                    </div>
                  )}
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={partnerTournament !== null}
        onClose={closePartnerModal}
        title={`Elegir pareja · ${partnerTournament?.name ?? ""}`}
        size="md"
      >
        {partnerTournament && (
          <div className="space-y-4">
            <p className="text-sm text-stadio-gray dark:text-white/60">
              En los torneos de dobles ambos jugadores deben tener el complemento correspondiente en la cuota, cumplir el nivel
              mínimo y la categoría, y no estar ya inscritos.
            </p>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
                Pareja
              </label>
              <Input
                value={partnerQuery}
                onChange={(event) => {
                  setPartnerQuery(event.target.value);
                  setPartnerId("");
                  setPartnerError("");
                }}
                placeholder="Buscar pareja..."
                aria-label="Buscar pareja por nombre"
                autoComplete="off"
              />
              {partnerId && (
                <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-green-100 bg-stadio-green-bg/60 p-2.5 dark:border-green-900/40 dark:bg-green-950/20">
                  <div className="flex min-w-0 items-center gap-2">
                    <ProfileAvatar
                      kind="client"
                      id={partnerId}
                      initials={
                        clients.find((item) => item.id === partnerId)?.initials ??
                        "?"
                      }
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-stadio-black dark:text-white">
                        {clientName(partnerId)}
                      </p>
                      <p className="truncate text-[11px] text-stadio-gray dark:text-white/50">
                        Pareja seleccionada
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setPartnerId("");
                      setPartnerQuery("");
                    }}
                  >
                    Quitar
                  </Button>
                </div>
              )}
              {!partnerId && partnerQuery.trim() !== "" && (
                <div className="mt-2 max-h-48 space-y-1.5 overflow-y-auto rounded-xl border border-gray-100 p-2 dark:border-white/10">
                  {partnerCandidates.length === 0 ? (
                    <p className="px-2 py-3 text-center text-xs text-stadio-gray dark:text-white/50">
                      No hay clientes con complemento de{" "}
                      {partnerTournament.sport === "padel" ? "Pádel" : "Tenis"} que
                      coincidan con «{partnerQuery.trim()}».
                    </p>
                  ) : (
                    partnerCandidates.map((candidate) => (
                      <button
                        key={candidate.id}
                        type="button"
                        onClick={() => {
                          setPartnerId(candidate.id);
                          setPartnerQuery(candidate.name);
                          setPartnerError("");
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-stadio-gray-light/70 dark:hover:bg-white/5"
                      >
                        <ProfileAvatar
                          kind="client"
                          id={candidate.id}
                          initials={candidate.initials}
                          size="sm"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-bold text-stadio-black dark:text-white">
                            {candidate.name}
                          </span>
                          <span className="block truncate text-[11px] text-stadio-gray dark:text-white/45">
                            {candidate.email}
                          </span>
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
              {!partnerId && partnerQuery.trim() === "" && (
                <p className="mt-1.5 text-[11px] text-stadio-gray dark:text-white/45">
                  Empieza a escribir para encontrar tu pareja.
                </p>
              )}
            </div>
            {partnerError && (
              <p className="rounded-xl border border-red-100 bg-red-50/70 px-3.5 py-2.5 text-xs font-semibold text-stadio-red dark:border-red-900/40 dark:bg-red-950/20">
                {partnerError}
              </p>
            )}
            <div className="flex justify-end gap-2 border-t border-gray-100 pt-3 dark:border-white/10">
              <Button variant="ghost" onClick={closePartnerModal}>
                CANCELAR
              </Button>
              <Button onClick={confirmPartnerRegistration}>
                CONFIRMAR INSCRIPCIÓN
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={bracketViewingId !== null}
        onClose={() => setBracketViewingId(null)}
        title={`Cuadro y resultados · ${
          tournaments.find((item) => item.id === bracketViewingId)?.name ?? ""
        }`}
        size="xl"
      >
        {bracketViewingId && (
          <TournamentBracketPanel
            tournamentId={bracketViewingId}
            canManage={false}
          />
        )}
      </Modal>

      <Confirmation
        open={cancelTarget !== null}
        title="Cancelar inscripción"
        message={`¿Cancelar tu inscripción en "${cancelTarget ? (tournaments.find((item) => item.id === cancelTarget.tournamentId)?.name ?? "") : ""}"?`}
        confirmLabel="Cancelar inscripción"
        danger
        onConfirm={confirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
