import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Plus,
  Trash2,
  Trophy,
} from "lucide-react";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Confirmation } from "../Confirmation";
import { EmptyState } from "../EmptyState";
import { Input } from "../Input";
import { Modal } from "../Modal";
import { clients } from "../../data/users";
import { useToast } from "../../hooks/useToast";
import {
  generateTournamentBracket,
  getRoundLabel,
  getTournamentChampionRegistrationId,
  getTournamentMatches,
  getTournamentRegistrations,
  hasTournamentBracket,
  recordTournamentMatchResult,
  useTournamentsState,
  type TournamentActor,
  type TournamentMatch,
  type TournamentMatchStatus,
} from "../../features/sports/tournaments";

interface TournamentBracketPanelProps {
  tournamentId: string;
  canManage: boolean;
  actor?: TournamentActor;
}

interface SetDraft {
  a: string;
  b: string;
}

const MATCH_STATUS_META: Record<
  TournamentMatchStatus,
  { label: string; variant: "neutral" | "info" | "success" | "warning" }
> = {
  pending: { label: "Pendiente", variant: "neutral" },
  ready: { label: "Listo", variant: "info" },
  finished: { label: "Finalizado", variant: "success" },
  bye: { label: "Bye", variant: "warning" },
};

function personName(id: string | undefined): string {
  if (!id) return "Por determinar";
  const client = clients.find((item) => item.id === id);
  return client?.name ?? "Cliente no disponible";
}

function registrationLabel(
  registrationId: string | undefined,
  tournamentId: string,
  registrations: ReturnType<typeof useTournamentsState>["registrations"]
): string {
  if (!registrationId) return "Por determinar";
  const registration = getTournamentRegistrations(tournamentId, registrations).find(
    (item) => item.id === registrationId
  );
  if (!registration) return "Inscripción no disponible";
  const player = personName(registration.playerId);
  return registration.partnerId
    ? `${player} + ${personName(registration.partnerId)}`
    : player;
}

function parseSets(drafts: SetDraft[]): { a: number; b: number }[] {
  return drafts.map((set) => ({ a: Number(set.a), b: Number(set.b) }));
}

export function TournamentBracketPanel({
  tournamentId,
  canManage,
  actor,
}: TournamentBracketPanelProps) {
  const { notify } = useToast();
  const { tournaments, registrations, matches } = useTournamentsState();
  const tournament = tournaments.find((item) => item.id === tournamentId);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);
  const [editingMatch, setEditingMatch] = useState<TournamentMatch | null>(null);
  const [scoreSets, setScoreSets] = useState<SetDraft[]>([]);
  const [resultError, setResultError] = useState("");

  const tournamentMatches = useMemo(
    () => getTournamentMatches(tournamentId, matches),
    [tournamentId, matches]
  );
  const bracketExists = hasTournamentBracket(tournamentId, matches);
  const tournamentRegistrations = getTournamentRegistrations(
    tournamentId,
    registrations
  );
  const championId = getTournamentChampionRegistrationId(tournamentId, matches);
  const effectiveActor: TournamentActor = actor ?? { role: "admin" };

  if (!tournament) {
    return (
      <EmptyState
        title="Torneo no encontrado"
        message="El torneo ya no está disponible."
      />
    );
  }

  const totalRounds =
    tournamentMatches.length > 0
      ? Math.max(...tournamentMatches.map((match) => match.round)) + 1
      : 0;

  const rounds = Array.from({ length: totalRounds }, (_, round) =>
    tournamentMatches
      .filter((match) => match.round === round)
      .sort((a, b) => a.matchIndex - b.matchIndex)
  );

  const generateBracket = () => {
    const result = generateTournamentBracket(tournamentId, effectiveActor, {
      shuffle: true,
    });
    if (!result.ok) {
      notify(result.error, "warning");
      setConfirmRegenerate(false);
      return;
    }
    notify("Cuadro de eliminatorias generado", "success");
    setConfirmRegenerate(false);
  };

  const requestGenerate = () => {
    if (bracketExists) setConfirmRegenerate(true);
    else generateBracket();
  };

  const openResultEditor = (match: TournamentMatch) => {
    setEditingMatch(match);
    setResultError("");
    setScoreSets(
      match.sets && match.sets.length > 0
        ? match.sets.map((set) => ({ a: String(set.a), b: String(set.b) }))
        : [
            { a: "6", b: "4" },
            { a: "6", b: "3" },
          ]
    );
  };

  const closeResultEditor = () => {
    setEditingMatch(null);
    setScoreSets([]);
    setResultError("");
  };

  const updateSet = (index: number, field: keyof SetDraft, value: string) => {
    setScoreSets((current) =>
      current.map((set, setIndex) =>
        setIndex === index ? { ...set, [field]: value } : set
      )
    );
    setResultError("");
  };

  const addSet = () => {
    if (scoreSets.length >= 3) return;
    setScoreSets((current) => [...current, { a: "6", b: "4" }]);
  };

  const removeSet = (index: number) => {
    if (scoreSets.length <= 1) return;
    setScoreSets((current) => current.filter((_, setIndex) => setIndex !== index));
  };

  const saveResult = () => {
    if (!editingMatch) return;
    const result = recordTournamentMatchResult({
      matchId: editingMatch.id,
      sets: parseSets(scoreSets),
      actor: effectiveActor,
    });
    if (!result.ok) {
      setResultError(result.message);
      return;
    }
    const winnerLabel = registrationLabel(
      result.winnerRegistrationId,
      tournamentId,
      registrations
    );
    notify(
      `${winnerLabel} pasa de ronda.${
        result.resetDownstream
          ? " Se han reiniciado los cruces posteriores."
          : ""
      }`,
      "success"
    );
    closeResultEditor();
  };

  const editingTotalRounds = totalRounds;
  const editingHomeLabel = editingMatch
    ? registrationLabel(editingMatch.homeRegistrationId, tournamentId, registrations)
    : "";
  const editingAwayLabel = editingMatch
    ? registrationLabel(editingMatch.awayRegistrationId, tournamentId, registrations)
    : "";

  return (
    <>
      <div className="space-y-4">
        {championId && (
          <div className="flex items-center gap-2 rounded-xl border border-green-100 bg-stadio-green-bg px-3.5 py-2.5 text-sm font-bold text-stadio-green dark:border-green-900/40 dark:bg-green-950/20 dark:text-green-300">
            <Trophy size={17} /> Campeón/a:{" "}
            {registrationLabel(championId, tournamentId, registrations)}
          </div>
        )}

        {!bracketExists ? (
          <div className="space-y-3">
            <EmptyState
              title="Cuadro de eliminatorias sin generar"
              message={
                tournamentRegistrations.length < 2
                  ? "Necesitas al menos 2 inscripciones para generar el cuadro."
                  : canManage
                    ? "Genera el cuadro cuando cierres las inscripciones."
                    : "El club todavía no ha publicado el cuadro de eliminatorias."
              }
            />
            {canManage && (
              <div className="flex justify-center">
                <Button
                  onClick={requestGenerate}
                  disabled={tournamentRegistrations.length < 2}
                >
                  GENERAR CUADRO
                </Button>
              </div>
            )}
          </div>
        ) : (
          <>
            {canManage && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-stadio-gray dark:text-white/50">
                  {tournamentMatches.length} partidos ·{" "}
                  {tournamentRegistrations.length} inscripciones
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setConfirmRegenerate(true)}
                >
                  REGENERAR CUADRO
                </Button>
              </div>
            )}
            <div className="overflow-x-auto pb-2">
              <div className="flex min-w-max gap-4">
                {rounds.map((roundMatches, round) => (
                  <div key={round} className="w-64 shrink-0 space-y-3">
                    <p className="text-center text-[10px] font-bold uppercase tracking-wider text-stadio-gray dark:text-white/45">
                      {getRoundLabel(round, totalRounds)}
                    </p>
                    {roundMatches.map((match) => {
                      const meta = MATCH_STATUS_META[match.status];
                      const homeLabel = registrationLabel(
                        match.homeRegistrationId,
                        tournamentId,
                        registrations
                      );
                      const awayLabel = registrationLabel(
                        match.awayRegistrationId,
                        tournamentId,
                        registrations
                      );
                      const homeWon =
                        Boolean(match.homeRegistrationId) &&
                        match.winnerRegistrationId === match.homeRegistrationId;
                      const awayWon =
                        Boolean(match.awayRegistrationId) &&
                        match.winnerRegistrationId === match.awayRegistrationId;
                      const homeSets = match.sets?.map((set) => set.a).join(" · ");
                      const awaySets = match.sets?.map((set) => set.b).join(" · ");
                      return (
                        <div
                          key={match.id}
                          className="rounded-xl border border-gray-100 p-2.5 dark:border-white/10"
                        >
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <Badge variant={meta.variant}>{meta.label}</Badge>
                            {match.sets && (
                              <span className="text-[10px] font-semibold text-stadio-gray dark:text-white/45">
                                {match.sets
                                  .map((set) => `${set.a}-${set.b}`)
                                  .join(", ")}
                              </span>
                            )}
                          </div>
                          <div
                            className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs ${
                              homeWon
                                ? "bg-stadio-green-bg font-bold text-stadio-green dark:bg-green-950/30 dark:text-green-300"
                                : "text-stadio-gray-dark dark:text-white/65"
                            }`}
                          >
                            <span className="inline-flex min-w-0 items-center gap-1">
                              {homeWon && <CheckCircle2 size={12} className="shrink-0" />}
                              <span className="truncate">{homeLabel}</span>
                            </span>
                            {homeSets && (
                              <span className="shrink-0 text-[11px] font-bold">
                                {homeSets}
                              </span>
                            )}
                          </div>
                          <div className="my-1 h-px bg-gray-100 dark:bg-white/10" />
                          <div
                            className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs ${
                              awayWon
                                ? "bg-stadio-green-bg font-bold text-stadio-green dark:bg-green-950/30 dark:text-green-300"
                                : "text-stadio-gray-dark dark:text-white/65"
                            }`}
                          >
                            <span className="inline-flex min-w-0 items-center gap-1">
                              {awayWon && <CheckCircle2 size={12} className="shrink-0" />}
                              <span className="truncate">{awayLabel}</span>
                            </span>
                            {awaySets && (
                              <span className="shrink-0 text-[11px] font-bold">
                                {awaySets}
                              </span>
                            )}
                          </div>
                          {canManage &&
                            (match.status === "ready" ||
                              match.status === "finished") && (
                              <Button
                                variant={
                                  match.status === "finished"
                                    ? "secondary"
                                    : "primary"
                                }
                                size="sm"
                                className="mt-2 w-full"
                                onClick={() => openResultEditor(match)}
                              >
                                {match.status === "finished"
                                  ? "EDITAR RESULTADO"
                                  : "REGISTRAR RESULTADO"}
                              </Button>
                            )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      <Modal
        open={editingMatch !== null}
        onClose={closeResultEditor}
        title={`Resultado · ${
          editingMatch
            ? getRoundLabel(editingMatch.round, editingTotalRounds)
            : ""
        }`}
        size="md"
      >
        {editingMatch && (
          <div className="space-y-4">
            <div className="rounded-xl border border-gray-100 bg-stadio-gray-light/60 p-3 text-xs dark:border-white/10 dark:bg-white/5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-stadio-black dark:text-white">
                  {editingHomeLabel}
                </span>
                <span className="text-stadio-gray">vs</span>
                <span className="font-bold text-stadio-black dark:text-white">
                  {editingAwayLabel}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
                  Marcador por sets
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={addSet}
                  disabled={scoreSets.length >= 3}
                >
                  <Plus size={13} /> AÑADIR SET
                </Button>
              </div>
              {scoreSets.map((set, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span className="w-14 text-xs font-bold text-stadio-gray">
                    Set {index + 1}
                  </span>
                  <Input
                    type="number"
                    min={0}
                    max={7}
                    value={set.a}
                    onChange={(event) => updateSet(index, "a", event.target.value)}
                    aria-label={`Juegos de ${editingHomeLabel} en el set ${index + 1}`}
                    className="w-20 text-center"
                  />
                  <span className="text-sm font-bold text-stadio-gray">–</span>
                  <Input
                    type="number"
                    min={0}
                    max={7}
                    value={set.b}
                    onChange={(event) => updateSet(index, "b", event.target.value)}
                    aria-label={`Juegos de ${editingAwayLabel} en el set ${index + 1}`}
                    className="w-20 text-center"
                  />
                  {scoreSets.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSet(index)}
                      className="rounded-lg p-2 text-stadio-gray-dark hover:bg-red-50 hover:text-stadio-red dark:text-white/60 dark:hover:bg-red-950/30"
                      aria-label={`Eliminar set ${index + 1}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {resultError && (
              <p className="rounded-xl border border-red-100 bg-red-50/70 px-3 py-2 text-xs font-semibold text-stadio-red dark:border-red-900/40 dark:bg-red-950/20">
                {resultError}
              </p>
            )}

            <div className="flex justify-end gap-2 border-t border-gray-100 pt-3 dark:border-white/10">
              <Button variant="ghost" onClick={closeResultEditor}>
                CANCELAR
              </Button>
              <Button onClick={saveResult}>GUARDAR RESULTADO</Button>
            </div>
          </div>
        )}
      </Modal>

      <Confirmation
        open={confirmRegenerate}
        title="Regenerar cuadro"
        message="Se borrarán todos los cruces y resultados actuales del cuadro. ¿Continuar?"
        confirmLabel="Regenerar"
        danger
        onConfirm={generateBracket}
        onCancel={() => setConfirmRegenerate(false)}
      />
    </>
  );
}
