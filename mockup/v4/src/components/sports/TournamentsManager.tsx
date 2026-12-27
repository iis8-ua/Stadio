import { useMemo, useState } from "react";
import {
  CalendarDays,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Card, CardBody, CardHeader } from "../Card";
import { Confirmation } from "../Confirmation";
import { EmptyState } from "../EmptyState";
import { Field, Input, Select, Textarea } from "../Input";
import { Modal } from "../Modal";
import { ProfileAvatar } from "../ProfileAvatar";
import { TournamentBracketPanel } from "./TournamentBracketPanel";
import { clients } from "../../data/users";
import { useToast } from "../../hooks/useToast";
import { SPORT_INFO, SPORTS_CATEGORIES } from "../../features/sports/sportsConfig";
import {
  formatSportRating,
  getSportsLevels,
  useSportsLevels,
} from "../../features/sports/sportsLevels";
import {
  createTournament,
  deleteTournament,
  getTournamentDateStatus,
  getTournamentEntryCount,
  getTournamentMinLevel,
  getTournamentRegistrations,
  removeTournamentRegistration,
  setTournamentStatus,
  TOURNAMENT_DATE_STATUS_LABELS,
  TOURNAMENT_FORMAT_LABELS,
  TOURNAMENT_STATUS_LABELS,
  updateTournament,
  useTournamentsState,
  type Tournament,
  type TournamentFormat,
  type TournamentStatus,
} from "../../features/sports/tournaments";
import { addLocalDays, startOfLocalDay, toLocalDateKey } from "../../utils/date";
import type { SportType } from "../../types";

interface TournamentsManagerProps {
  sports: SportType[];
  role: "admin" | "trainer";
  employeeId?: string;
  employeeName: string;
  /** false = solo consulta de torneos, cuadro y resultados (portal entrenador). */
  manageTournaments?: boolean;
}

interface TournamentDraft {
  id: string | null;
  name: string;
  description: string;
  sport: SportType;
  format: TournamentFormat;
  category: string;
  minLevelId: string;
  date: string;
  startTime: string;
  registrationDeadline: string;
  maxParticipants: string;
  court: string;
  status: TournamentStatus;
}

const STATUS_VARIANTS: Record<
  TournamentStatus,
  "neutral" | "success" | "warning" | "info"
> = {
  draft: "neutral",
  published: "success",
  closed: "warning",
  finished: "info",
};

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

function futureDate(days: number): string {
  return toLocalDateKey(addLocalDays(startOfLocalDay(new Date()), days));
}

function clientName(id: string | undefined): string {
  if (!id) return "—";
  const client = clients.find((item) => item.id === id);
  return client?.name ?? "Cliente no disponible";
}

export function TournamentsManager({
  sports,
  role,
  employeeId,
  employeeName,
  manageTournaments = true,
}: TournamentsManagerProps) {
  const { notify } = useToast();
  const { tournaments, registrations } = useTournamentsState();
  const [draft, setDraft] = useState<TournamentDraft | null>(null);
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Tournament | null>(null);
  const [viewing, setViewing] = useState<Tournament | null>(null);
  const [bracketViewingId, setBracketViewingId] = useState<string | null>(null);
  const [now] = useState(() => new Date());
  const actor = role === "admin"
    ? ({ role: "admin" } as const)
    : ({ role: "trainer", employeeId } as const);

  const formSport = draft?.sport ?? sports[0] ?? "padel";
  const formLevels = useSportsLevels(formSport);
  const activeFormLevels = useMemo(
    () => formLevels.filter((level) => level.active),
    [formLevels]
  );

  const visible = useMemo(
    () =>
      tournaments
        .filter((tournament) => sports.includes(tournament.sport))
        .sort(
          (a, b) =>
            a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
        ),
    [tournaments, sports]
  );

  const viewingRegistrations = viewing
    ? getTournamentRegistrations(viewing.id, registrations)
    : [];

  const openNew = () => {
    if (sports.length === 0) return;
    const sport = sports[0];
    const levels = getSportsLevels(sport).filter((level) => level.active);
    setFormError("");
    setDraft({
      id: null,
      name: "",
      description: "",
      sport,
      format: "individual",
      category: SPORTS_CATEGORIES[sport][0] ?? "Adultos",
      minLevelId: levels[0]?.id ?? "",
      date: futureDate(14),
      startTime: "10:00",
      registrationDeadline: futureDate(10),
      maxParticipants: "16",
      court: "",
      status: "published",
    });
  };

  const openEdit = (tournament: Tournament) => {
    setFormError("");
    setDraft({
      id: tournament.id,
      name: tournament.name,
      description: tournament.description ?? "",
      sport: tournament.sport,
      format: tournament.format,
      category: tournament.category,
      minLevelId: tournament.minLevelId,
      date: tournament.date,
      startTime: tournament.startTime,
      registrationDeadline: tournament.registrationDeadline,
      maxParticipants: String(tournament.maxParticipants),
      court: tournament.court ?? "",
      status: tournament.status,
    });
  };

  const updateDraft = (patch: Partial<TournamentDraft>) => {
    setFormError("");
    setDraft((current) => {
      if (!current) return current;
      const next = { ...current, ...patch };
      if (patch.sport && patch.sport !== current.sport) {
        const levels = getSportsLevels(patch.sport).filter((level) => level.active);
        next.category = SPORTS_CATEGORIES[patch.sport][0] ?? "Adultos";
        next.minLevelId = levels[0]?.id ?? "";
      }
      return next;
    });
  };

  const save = () => {
    if (!draft) return;
    const input = {
      name: draft.name,
      description: draft.description,
      sport: draft.sport,
      format: draft.format,
      category: draft.category,
      minLevelId: draft.minLevelId,
      date: draft.date,
      startTime: draft.startTime,
      registrationDeadline: draft.registrationDeadline,
      maxParticipants: Number(draft.maxParticipants),
      court: draft.court,
      status: draft.status,
    };
    const result = draft.id
      ? updateTournament(draft.id, input)
      : createTournament(input, { role, employeeId, name: employeeName });
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    notify(draft.id ? "Torneo actualizado" : "Torneo creado", "success");
    setDraft(null);
    setFormError("");
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const result = deleteTournament(deleteTarget.id);
    if (!result.ok) {
      notify(result.error, "error");
      return;
    }
    notify("Torneo eliminado", "info");
    setDeleteTarget(null);
  };

  const changeStatus = (tournament: Tournament, status: TournamentStatus) => {
    setTournamentStatus(tournament.id, status);
    notify(
      status === "published"
        ? "Torneo publicado"
        : status === "closed"
          ? "Inscripciones cerradas"
          : "Torneo finalizado",
      "success"
    );
  };

  if (sports.length === 0) {
    return (
      <Card>
        <CardBody>
          <EmptyState
            title="Sin deportes disponibles"
            message="Tu perfil no tiene pádel ni tenis asignados para gestionar torneos."
          />
        </CardBody>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader
          title="Torneos"
          subtitle={`${visible.length} ${visible.length === 1 ? "torneo configurado" : "torneos configurados"}`}
          action={
            manageTournaments ? (
              <Button size="sm" onClick={openNew}>
                <Plus size={14} /> NUEVO TORNEO
              </Button>
            ) : undefined
          }
        />
        <CardBody className="space-y-3">
          {visible.length === 0 ? (
            <EmptyState
              title="Sin torneos"
              message={
                manageTournaments
                  ? "Crea el primer torneo indicando deporte, formato, nivel mínimo y fecha límite."
                  : "Todavía no hay torneos para tus deportes."
              }
            />
          ) : (
            visible.map((tournament) => {
              const minLevel = getTournamentMinLevel(tournament);
              const entries = getTournamentEntryCount(tournament.id, registrations);
              const dateStatus = getTournamentDateStatus(tournament, registrations, now);
              return (
                <div
                  key={tournament.id}
                  className="rounded-2xl border border-gray-100 p-4 dark:border-white/10"
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="error">
                          {SPORT_INFO[tournament.sport].name}
                        </Badge>
                        <Badge variant="neutral">
                          {TOURNAMENT_FORMAT_LABELS[tournament.format]}
                        </Badge>
                        <Badge variant="neutral">{tournament.category}</Badge>
                        <Badge variant={STATUS_VARIANTS[tournament.status]}>
                          {TOURNAMENT_STATUS_LABELS[tournament.status]}
                        </Badge>
                        <Badge variant={DATE_STATUS_VARIANTS[dateStatus]}>
                          {TOURNAMENT_DATE_STATUS_LABELS[dateStatus]}
                        </Badge>
                      </div>
                      <div>
                        <p className="text-base font-extrabold text-stadio-black dark:text-white">
                          {tournament.name}
                        </p>
                        {tournament.description && (
                          <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                            {tournament.description}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stadio-gray dark:text-white/55">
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
                          Plazo: {tournament.registrationDeadline}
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
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      {manageTournaments && tournament.status === "draft" && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => changeStatus(tournament, "published")}
                        >
                          Publicar
                        </Button>
                      )}
                      {manageTournaments && tournament.status === "published" && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => changeStatus(tournament, "closed")}
                        >
                          Cerrar
                        </Button>
                      )}
                      {manageTournaments && tournament.status === "closed" && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => changeStatus(tournament, "published")}
                        >
                          Reabrir
                        </Button>
                      )}
                      {manageTournaments &&
                        (tournament.status === "published" ||
                          tournament.status === "closed") && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => changeStatus(tournament, "finished")}
                          >
                            Finalizar
                          </Button>
                        )}
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setBracketViewingId(tournament.id)}
                      >
                        <Trophy size={14} /> Cuadro
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setViewing(tournament)}
                      >
                        <Users size={14} /> {entries}
                      </Button>
                      {manageTournaments && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(tournament)}
                            aria-label={`Editar ${tournament.name}`}
                          >
                            <Pencil size={14} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(tournament)}
                            aria-label={`Eliminar ${tournament.name}`}
                          >
                            <Trash2 size={14} />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </CardBody>
      </Card>

      <Modal
        open={draft !== null}
        onClose={() => {
          setDraft(null);
          setFormError("");
        }}
        title={draft?.id ? "Editar torneo" : "Nuevo torneo"}
        size="lg"
      >
        {draft && (
          <div className="space-y-3">
            <Field label="Nombre">
              <Input
                value={draft.name}
                onChange={(event) => updateDraft({ name: event.target.value })}
                placeholder="Ej. Torneo de Pádel de Navidad"
              />
            </Field>
            <Field label="Descripción">
              <Textarea
                rows={2}
                value={draft.description}
                onChange={(event) => updateDraft({ description: event.target.value })}
                placeholder="Descripción opcional del torneo"
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Deporte">
                <Select
                  value={draft.sport}
                  onChange={(event) =>
                    updateDraft({ sport: event.target.value as SportType })
                  }
                >
                  {sports.map((sport) => (
                    <option key={sport} value={sport}>
                      {SPORT_INFO[sport].name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Formato">
                <Select
                  value={draft.format}
                  onChange={(event) =>
                    updateDraft({ format: event.target.value as TournamentFormat })
                  }
                >
                  <option value="individual">Individual</option>
                  <option value="doubles">Dobles</option>
                </Select>
              </Field>
              <Field label="Categoría">
                <Select
                  value={draft.category}
                  onChange={(event) => updateDraft({ category: event.target.value })}
                >
                  {(SPORTS_CATEGORIES[draft.sport] ?? []).map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Nivel mínimo">
                <Select
                  value={draft.minLevelId}
                  onChange={(event) => updateDraft({ minLevelId: event.target.value })}
                >
                  {activeFormLevels.map((level) => (
                    <option key={level.id} value={level.id}>
                      {level.name} ({formatSportRating(level.minRating)}–
                      {formatSportRating(level.maxRating)})
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Fecha del torneo">
                <Input
                  type="date"
                  value={draft.date}
                  onChange={(event) => updateDraft({ date: event.target.value })}
                />
              </Field>
              <Field label="Hora de inicio">
                <Input
                  type="time"
                  value={draft.startTime}
                  onChange={(event) => updateDraft({ startTime: event.target.value })}
                />
              </Field>
              <Field label="Fecha límite de inscripción">
                <Input
                  type="date"
                  value={draft.registrationDeadline}
                  onChange={(event) =>
                    updateDraft({ registrationDeadline: event.target.value })
                  }
                />
              </Field>
              <Field
                label={`Plazas máximas (${
                  draft.format === "doubles" ? "parejas" : "jugadores"
                })`}
              >
                <Input
                  type="number"
                  min={1}
                  value={draft.maxParticipants}
                  onChange={(event) =>
                    updateDraft({ maxParticipants: event.target.value })
                  }
                />
              </Field>
              <Field label="Instalación (opcional)">
                <Input
                  value={draft.court}
                  onChange={(event) => updateDraft({ court: event.target.value })}
                  placeholder="Ej. Pádel 1"
                />
              </Field>
            </div>
            {formError && (
              <p className="rounded-xl border border-red-100 bg-red-50/70 px-3.5 py-2.5 text-xs font-semibold text-stadio-red dark:border-red-900/40 dark:bg-red-950/20">
                {formError}
              </p>
            )}
            <div className="flex justify-end gap-2 border-t border-gray-100 pt-3 dark:border-white/10">
              <Button
                variant="ghost"
                onClick={() => {
                  setDraft(null);
                  setFormError("");
                }}
              >
                CANCELAR
              </Button>
              <Button onClick={save}>
                {draft.id ? "GUARDAR CAMBIOS" : "CREAR TORNEO"}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={viewing !== null}
        onClose={() => setViewing(null)}
        title={`Inscritos · ${viewing?.name ?? ""}`}
        size="lg"
      >
        {viewing && (
          <div className="space-y-3">
            <p className="text-xs text-stadio-gray dark:text-white/50">
              {TOURNAMENT_FORMAT_LABELS[viewing.format]} ·{" "}
              {viewingRegistrations.length}/{viewing.maxParticipants}{" "}
              {viewing.format === "doubles" ? "parejas" : "jugadores"}
            </p>
            {viewingRegistrations.length === 0 ? (
              <EmptyState
                title="Sin inscripciones"
                message="Todavía no hay clientes inscritos en este torneo."
              />
            ) : (
              <div className="space-y-2">
                {viewingRegistrations.map((registration) => (
                  <div
                    key={registration.id}
                    className="flex flex-col gap-2 rounded-xl border border-gray-100 p-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <ProfileAvatar
                        kind="client"
                        id={registration.playerId}
                        initials={
                          clients.find((item) => item.id === registration.playerId)
                            ?.initials ?? "?"
                        }
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-stadio-black dark:text-white">
                          {clientName(registration.playerId)}
                          {registration.partnerId
                            ? ` + ${clientName(registration.partnerId)}`
                            : ""}
                        </p>
                        <p className="text-[11px] text-stadio-gray dark:text-white/45">
                          Inscripción: {registration.createdAt.slice(0, 10)}
                        </p>
                      </div>
                    </div>
                    {manageTournaments && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const result = removeTournamentRegistration(registration.id);
                          if (!result.ok) notify(result.message, "warning");
                          else notify("Inscripción retirada", "info");
                        }}
                      >
                        Retirar
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-end border-t border-gray-100 pt-3 dark:border-white/10">
              <Button variant="secondary" onClick={() => setViewing(null)}>
                CERRAR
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
            canManage
            actor={actor}
          />
        )}
      </Modal>

      <Confirmation
        open={deleteTarget !== null}
        title="Eliminar torneo"
        message={`¿Eliminar "${deleteTarget?.name ?? ""}"? Solo es posible si no tiene inscripciones.`}
        confirmLabel="Eliminar"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
