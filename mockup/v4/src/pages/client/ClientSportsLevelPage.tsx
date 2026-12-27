import { useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Target,
} from "lucide-react";
import { BackButton } from "../../components/BackButton";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { Modal } from "../../components/Modal";
import { useCurrentClient } from "../../features/auth/useCurrentClient";
import { useClientMembership } from "../../features/membership/membershipStore";
import {
  formatSportRating,
  sportRatingLabel,
  useSportsLevels,
} from "../../features/sports/sportsLevels";
import {
  useSportsProfile,
  type PlayerSportProfile,
} from "../../features/sports/sportsProfile";
import {
  SPORTS_QUESTIONNAIRE,
  applySportsQuestionnaire,
} from "../../features/sports/sportsRating";
import { SPORT_INFO } from "../../features/sports/sportsConfig";
import { useToast } from "../../hooks/useToast";
import type { SportType } from "../../types";

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ProfileCard({
  sport,
  profile,
  onQuestionnaire,
}: {
  sport: SportType;
  profile: PlayerSportProfile;
  onQuestionnaire: () => void;
}) {
  const levels = useSportsLevels(sport);
  const info = SPORT_INFO[sport];
  return (
    <Card>
      <CardHeader
        title={info.name.toUpperCase()}
        subtitle="Nivel deportivo actual"
        action={
          <Badge variant={profile.questionnaireDone ? "success" : "warning"}>
            {profile.questionnaireDone ? "Nivel activo" : "Sin cuestionario"}
          </Badge>
        }
      />
      <CardBody className="space-y-4">
        {profile.questionnaireDone ? (
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-3xl font-extrabold tracking-tight text-stadio-black dark:text-white">
                {formatSportRating(profile.rating)}
              </p>
              <p className="mt-0.5 text-sm font-bold text-stadio-red">
                {sportRatingLabel(sport, profile.rating, levels).split(" · ")[1]}
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-stadio-red/30 bg-stadio-red/[0.02] p-4 text-center">
            <Target size={22} className="mx-auto text-stadio-red" />
            <p className="mt-2 text-sm font-bold text-stadio-black dark:text-white">
              Todavía no tienes nivel de {info.name.toLowerCase()}
            </p>
            <p className="mt-1 text-xs text-stadio-gray dark:text-white/50">
              Completa el cuestionario inicial para obtener tu nivel orientativo.
            </p>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={onQuestionnaire}>
            <Target size={14} />{" "}
            {profile.questionnaireDone ? "REPETIR CUESTIONARIO" : "HACER CUESTIONARIO"}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

export function ClientSportsLevelPage() {
  const { notify } = useToast();
  const client = useCurrentClient();
  const membership = useClientMembership(client.id);
  const visibleSports = useMemo<SportType[]>(
    () => [
      ...(membership.addons.includes("padel") ? (["padel"] as SportType[]) : []),
      ...(membership.addons.includes("tennis") ? (["tennis"] as SportType[]) : []),
    ],
    [membership.addons]
  );
  const padelProfile = useSportsProfile(client.id, "padel");
  const tennisProfile = useSportsProfile(client.id, "tennis");

  const [questionnaireSport, setQuestionnaireSport] = useState<SportType | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [questionnaireError, setQuestionnaireError] = useState("");

  const history = useMemo(() => {
    const entries = [
      ...(visibleSports.includes("padel")
        ? padelProfile.history.map((entry) => ({ ...entry, sport: "padel" as SportType }))
        : []),
      ...(visibleSports.includes("tennis")
        ? tennisProfile.history.map((entry) => ({ ...entry, sport: "tennis" as SportType }))
        : []),
    ];
    return entries.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 20);
  }, [padelProfile.history, tennisProfile.history, visibleSports]);

  const openQuestionnaire = (sport: SportType) => {
    setQuestionnaireSport(sport);
    setAnswers({});
    setQuestionnaireError("");
  };

  const submitQuestionnaire = () => {
    if (!questionnaireSport) return;
    const missing = SPORTS_QUESTIONNAIRE.find(
      (question) => answers[question.id] === undefined
    );
    if (missing) {
      setQuestionnaireError("Responde a todas las preguntas para calcular tu nivel.");
      return;
    }
    const updated = applySportsQuestionnaire(client.id, questionnaireSport, answers);
    notify(
      `Nivel de ${SPORT_INFO[questionnaireSport].name.toLowerCase()} actualizado: ${sportRatingLabel(
        questionnaireSport,
        updated.rating
      )}`,
      "success"
    );
    setQuestionnaireSport(null);
    setQuestionnaireError("");
  };

  return (
    <div className="space-y-5">
      <BackButton />

      <div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
            Mi nivel deportivo
          </h1>
          <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
            Consulta tu nivel de pádel y tenis, actualízalo con el cuestionario y revisa los
            ajustes realizados por los entrenadores.
          </p>
        </div>
      </div>

      {visibleSports.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              title="Sin nivel deportivo disponible"
              message="El nivel de pádel y tenis solo está disponible para clientes con el complemento de Pádel o Tenis en su tipo de socio."
            />
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {visibleSports.map((sport) => (
            <ProfileCard
              key={sport}
              sport={sport}
              profile={sport === "padel" ? padelProfile : tennisProfile}
              onQuestionnaire={() => openQuestionnaire(sport)}
            />
          ))}
        </div>
      )}

      {visibleSports.length > 0 && (
        <Card>
          <CardHeader
            title="HISTORIAL DE NIVEL"
            subtitle="Subidas y bajadas realizadas por tu entrenador"
          />
          <CardBody>
            {history.length === 0 ? (
              <EmptyState
                title="Sin cambios registrados"
                message="Cuando completes el cuestionario o tu entrenador ajuste tu nivel, aparecerá aquí."
              />
            ) : (
              <div className="space-y-2">
                {history.map((entry) => {
                  const isCoach = entry.kind === "coach_adjustment";
                  const positive = entry.delta > 0;
                  return (
                    <div
                      key={`${entry.sport}-${entry.id}`}
                      className="flex flex-col gap-2 rounded-xl border border-gray-100 p-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span
                          className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                            isCoach && positive
                              ? "bg-stadio-green-bg text-stadio-green dark:bg-green-950/40 dark:text-green-300"
                              : isCoach && entry.delta < 0
                                ? "bg-red-100 text-stadio-red dark:bg-red-950/40 dark:text-red-300"
                                : "bg-stadio-red/10 text-stadio-red"
                          }`}
                        >
                          {isCoach ? (
                            positive ? (
                              <ArrowUpRight size={16} />
                            ) : (
                              <ArrowDownRight size={16} />
                            )
                          ) : (
                            <CheckCircle2 size={16} />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-stadio-black dark:text-white">
                            {entry.note} · {SPORT_INFO[entry.sport].name}
                          </p>
                          <p className="mt-0.5 text-xs text-stadio-gray-dark dark:text-white/60">
                            {entry.coachName ? `Entrenador: ${entry.coachName}` : "Cuestionario"}
                            {entry.sessionLabel ? ` · ${entry.sessionLabel}` : ""}
                          </p>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-stadio-gray dark:text-white/40">
                            <Clock size={11} /> {formatDateTime(entry.date)}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge variant="neutral">
                          {formatSportRating(entry.rating)}
                        </Badge>
                        {entry.delta !== 0 && (
                          <Badge variant={entry.delta > 0 ? "success" : "error"}>
                            {entry.delta > 0 ? "+" : "−"}
                            {formatSportRating(Math.abs(entry.delta))}
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardBody>
        </Card>
      )}

      <Modal
        open={questionnaireSport !== null}
        onClose={() => setQuestionnaireSport(null)}
        title={`Cuestionario de nivel · ${
          questionnaireSport ? SPORT_INFO[questionnaireSport].name : ""
        }`}
        size="lg"
      >
        {questionnaireSport && (
          <div className="space-y-4">
            <p className="text-sm text-stadio-gray dark:text-white/60">
              Responde con sinceridad. El resultado es un nivel orientativo inicial; después
              tu entrenador podrá subirlo o bajarlo tras los entrenamientos.
            </p>
            {SPORTS_QUESTIONNAIRE.map((question) => (
              <div key={question.id}>
                <p className="mb-2 text-sm font-bold text-stadio-black dark:text-white">
                  {question.question}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {question.options.map((option) => {
                    const selected = answers[question.id] === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setAnswers((current) => ({
                            ...current,
                            [question.id]: option.value,
                          }));
                          setQuestionnaireError("");
                        }}
                        className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                          selected
                            ? "border-stadio-red bg-stadio-red/5 text-stadio-red dark:border-stadio-red/60 dark:bg-stadio-red/10"
                            : "border-gray-200 text-stadio-gray-dark hover:border-stadio-red/40 dark:border-white/10 dark:text-white/60"
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            {questionnaireError && (
              <p className="rounded-xl border border-red-100 bg-red-50/70 px-3 py-2 text-xs font-semibold text-stadio-red dark:border-red-900/40 dark:bg-red-950/20">
                {questionnaireError}
              </p>
            )}
            <div className="flex justify-end gap-2 border-t border-gray-100 pt-3 dark:border-white/10">
              <Button variant="ghost" onClick={() => setQuestionnaireSport(null)}>
                CANCELAR
              </Button>
              <Button onClick={submitQuestionnaire}>CALCULAR MI NIVEL</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
