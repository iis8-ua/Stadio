import { useMemo, useState } from "react";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Card, CardBody, CardHeader } from "../Card";
import { Confirmation } from "../Confirmation";
import { EmptyState } from "../EmptyState";
import { Field, Input, Select } from "../Input";
import { Modal } from "../Modal";
import { useToast } from "../../hooks/useToast";
import { SPORT_INFO } from "../../features/sports/sportsConfig";
import {
  createSportLevel,
  deleteSportLevel,
  formatSportRating,
  sportLevelUsage,
  updateSportLevel,
  useSportsLevels,
  type SportLevelConfig,
} from "../../features/sports/sportsLevels";
import type { SportType } from "../../types";

interface SportsLevelsManagerProps {
  sports: SportType[];
  title?: string;
  subtitle?: string;
}

interface LevelDraft {
  id: string | null;
  name: string;
  minRating: string;
  maxRating: string;
  color: string;
  active: boolean;
}

export function SportsLevelsManager({
  sports,
  title = "Niveles deportivos",
  subtitle = "Los niveles se usan para clasificar a los jugadores y controlar quién puede reservar cada clase.",
}: SportsLevelsManagerProps) {
  const { notify } = useToast();
  const [activeSport, setActiveSport] = useState<SportType>(sports[0] ?? "padel");
  const currentSport = sports.includes(activeSport) ? activeSport : sports[0] ?? "padel";
  const levels = useSportsLevels(currentSport);
  const [draft, setDraft] = useState<LevelDraft | null>(null);
  const [draftError, setDraftError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<SportLevelConfig | null>(null);

  const activeLevels = useMemo(
    () => levels.filter((level) => level.active).sort((a, b) => a.minRating - b.minRating),
    [levels]
  );
  const orderedLevels = useMemo(
    () => [...levels].sort((a, b) => a.minRating - b.minRating || a.order - b.order),
    [levels]
  );

  const openNew = () => {
    setDraftError("");
    const last = activeLevels[activeLevels.length - 1];
    const min = last ? last.maxRating : 0;
    setDraft({
      id: null,
      name: "",
      minRating: String(Math.min(7, min)),
      maxRating: "7",
      color: "#d71920",
      active: true,
    });
  };

  const openEdit = (level: SportLevelConfig) => {
    setDraftError("");
    setDraft({
      id: level.id,
      name: level.name,
      minRating: String(level.minRating),
      maxRating: String(level.maxRating),
      color: level.color,
      active: level.active,
    });
  };

  const save = () => {
    if (!draft) return;
    const input = {
      name: draft.name,
      minRating: Number(draft.minRating),
      maxRating: Number(draft.maxRating),
      color: draft.color,
      active: draft.active,
    };
    const result = draft.id
      ? updateSportLevel(currentSport, draft.id, input)
      : createSportLevel(currentSport, input);
    if (!result.ok) {
      setDraftError(result.error ?? "No se pudo guardar el nivel.");
      return;
    }
    notify(draft.id ? "Nivel actualizado" : "Nivel creado", "success");
    setDraft(null);
    setDraftError("");
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const result = deleteSportLevel(currentSport, deleteTarget.id);
    if (!result.ok) {
      notify(result.error, "error");
      setDeleteTarget(null);
      return;
    }
    notify("Nivel eliminado", "info");
    setDeleteTarget(null);
  };

  if (sports.length === 0) {
    return (
      <Card>
        <CardBody>
          <EmptyState
            title="Sin deportes asignados"
            message="Tu perfil no tiene pádel ni tenis asignados para configurar niveles."
          />
        </CardBody>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader
          title={title}
          subtitle={subtitle}
          action={
            <Button size="sm" onClick={openNew}>
              <Plus size={14} /> NUEVO NIVEL
            </Button>
          }
        />
        <CardBody className="space-y-4">
          {sports.length > 1 && (
            <div className="flex w-fit items-center gap-1 rounded-xl border border-gray-200 bg-stadio-gray-light/60 p-1 dark:border-white/10 dark:bg-white/5">
              {sports.map((sport) => (
                <button
                  key={sport}
                  type="button"
                  onClick={() => setActiveSport(sport)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                    currentSport === sport
                      ? "bg-stadio-red text-white"
                      : "text-stadio-gray-dark hover:bg-white dark:text-white/60 dark:hover:bg-white/10"
                  }`}
                >
                  {SPORT_INFO[sport].name.toUpperCase()}
                </button>
              ))}
            </div>
          )}

          {orderedLevels.length === 0 ? (
            <EmptyState
              title="Sin niveles configurados"
              message="Crea el primer nivel para este deporte."
            />
          ) : (
            <div className="space-y-2">
              {orderedLevels.map((level) => {
                const usage = sportLevelUsage(currentSport, level);
                return (
                  <div
                    key={level.id}
                    className="flex flex-col gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10 sm:flex-row sm:items-center"
                  >
                    <span
                      className="h-10 w-1.5 shrink-0 rounded-full sm:h-9"
                      style={{ backgroundColor: level.color }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-stadio-black dark:text-white">
                          {level.name}
                        </p>
                        {!level.active && <Badge variant="neutral">Inactivo</Badge>}
                      </div>
                      <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                        Nivel {formatSportRating(level.minRating)} –{" "}
                        {formatSportRating(level.maxRating)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Badge variant="neutral">
                        {usage} {usage === 1 ? "clase/sesión" : "clases/sesiones"}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(level)}
                        aria-label={`Editar ${level.name}`}
                      >
                        <Pencil size={14} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(level)}
                        aria-label={`Eliminar ${level.name}`}
                        title={
                          usage > 0
                            ? "No se puede eliminar un nivel con clases o sesiones asociadas"
                            : "Eliminar nivel"
                        }
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>

      <Modal
        open={draft !== null}
        onClose={() => {
          setDraft(null);
          setDraftError("");
        }}
        title={draft?.id ? "Editar nivel" : "Nuevo nivel"}
      >
        {draft && (
          <div className="space-y-3">
            <Field label="Nombre">
              <Input
                value={draft.name}
                onChange={(event) => {
                  setDraft({ ...draft, name: event.target.value });
                  setDraftError("");
                }}
                placeholder="Ej. Intermedio"
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nivel mínimo (0–7)">
                <Input
                  type="number"
                  step="0.01"
                  min={0}
                  max={7}
                  value={draft.minRating}
                  onChange={(event) => {
                    setDraft({ ...draft, minRating: event.target.value });
                    setDraftError("");
                  }}
                />
              </Field>
              <Field label="Nivel máximo (0–7)">
                <Input
                  type="number"
                  step="0.01"
                  min={0}
                  max={7}
                  value={draft.maxRating}
                  onChange={(event) => {
                    setDraft({ ...draft, maxRating: event.target.value });
                    setDraftError("");
                  }}
                />
              </Field>
              <Field label="Color">
                <Input
                  type="color"
                  value={draft.color}
                  onChange={(event) => setDraft({ ...draft, color: event.target.value })}
                  className="h-10"
                />
              </Field>
              <Field label="Estado">
                <Select
                  value={draft.active ? "active" : "inactive"}
                  onChange={(event) =>
                    setDraft({ ...draft, active: event.target.value === "active" })
                  }
                >
                  <option value="active">Activo</option>
                  <option value="inactive">Inactivo</option>
                </Select>
              </Field>
            </div>
            {draftError && (
              <p className="rounded-lg bg-red-50 p-2 text-xs font-semibold text-stadio-red dark:bg-red-950/30">
                {draftError}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  setDraft(null);
                  setDraftError("");
                }}
              >
                Cancelar
              </Button>
              <Button onClick={save}>
                {draft.id ? (
                  <>
                    <Check size={14} /> GUARDAR NIVEL
                  </>
                ) : (
                  <>
                    <Plus size={14} /> CREAR NIVEL
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Confirmation
        open={deleteTarget !== null}
        title="Eliminar nivel"
        message={`¿Eliminar el nivel "${deleteTarget?.name ?? ""}" de ${SPORT_INFO[currentSport].name}? Solo es posible si no tiene clases o sesiones asociadas y la escala sigue siendo válida.`}
        confirmLabel="Eliminar"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
