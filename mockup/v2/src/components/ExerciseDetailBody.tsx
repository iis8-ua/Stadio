import { useState } from "react";
import type { ReactNode } from "react";
import { Dumbbell } from "lucide-react";
import { Card, CardHeader, CardBody } from "./Card";
import { Badge } from "./Badge";
import { bodyPartLabel, difficultyLabel, equipmentLabel, targetLabel } from "../features/exercises/labels";
import type { CatalogExercise } from "../types";

type Gender = "male" | "female";

/**
 * Cuerpo del detalle de un ejercicio (vídeo, músculos, pasos, consejos...).
 * Reutilizable tanto en la ficha de la biblioteca como en el selector de rutinas.
 */
export function ExerciseDetailBody({
  exercise,
  action,
}: {
  exercise: CatalogExercise;
  action?: ReactNode;
}) {
  const [gender, setGender] = useState<Gender>("male");

  const hasMaleVideo = Boolean(exercise.videos?.male);
  const hasFemaleVideo = Boolean(exercise.videos?.female);
  const activeGender: Gender = gender === "male" && !hasMaleVideo && hasFemaleVideo ? "female" : gender;
  const videoUrl = exercise.videos?.[activeGender] ?? exercise.videos?.male ?? exercise.videos?.female;
  const poster =
    exercise.thumbnails?.[activeGender] ?? exercise.thumbnails?.male ?? exercise.thumbnails?.female;

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="bg-black">
            {videoUrl ? (
              <video
                key={videoUrl}
                src={videoUrl}
                poster={poster}
                controls
                autoPlay
                loop
                muted
                playsInline
                className="aspect-video w-full"
              />
            ) : poster ? (
              <img src={poster} alt={exercise.name} className="aspect-video w-full object-cover" />
            ) : (
              <div className="grid aspect-video w-full place-items-center text-white/40">
                <Dumbbell size={40} />
              </div>
            )}
          </div>
          {(exercise.videos?.male || exercise.videos?.female) && (
            <CardBody className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stadio-gray dark:text-white/50">Modelo del vídeo</span>
              <div className="flex gap-1 rounded-lg bg-stadio-gray-light p-1 dark:bg-white/10">
                {(["male", "female"] as Gender[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    disabled={!exercise.videos?.[g]}
                    aria-pressed={activeGender === g}
                    className={`rounded-md px-3 py-1 text-xs font-bold transition-colors disabled:opacity-40 ${
                      activeGender === g ? "bg-stadio-red text-white" : "text-stadio-gray-dark dark:text-white/60"
                    }`}
                  >
                    {g === "male" ? "Hombre" : "Mujer"}
                  </button>
                ))}
              </div>
            </CardBody>
          )}
        </Card>

        <div className="space-y-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
              {exercise.name}
            </h1>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge variant="neutral">{bodyPartLabel(exercise.bodyPart)}</Badge>
              <Badge variant="info">{difficultyLabel(exercise.difficulty)}</Badge>
              {exercise.compound && <Badge variant="success">Compuesto</Badge>}
              {exercise.unilateral && <Badge variant="warning">Unilateral</Badge>}
            </div>
          </div>

          {exercise.shortDescription && (
            <p className="text-sm text-stadio-gray-dark dark:text-white/70">{exercise.shortDescription}</p>
          )}

          {action && <div className="flex flex-wrap gap-2">{action}</div>}

          <Card>
            <CardHeader title="MÚSCULOS" />
            <CardBody className="space-y-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-stadio-gray dark:text-white/50">
                  Principal
                </p>
                <p className="text-sm font-bold text-stadio-black dark:text-white">{targetLabel(exercise.target)}</p>
              </div>
              {exercise.secondaryMuscles && exercise.secondaryMuscles.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-stadio-gray dark:text-white/50">
                    Secundarios
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {exercise.secondaryMuscles.map((m) => (
                      <Badge key={m} variant="neutral">
                        {targetLabel(m)}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-stadio-gray dark:text-white/50">
                  Equipamiento
                </p>
                <p className="text-sm font-bold text-stadio-black dark:text-white">
                  {equipmentLabel(exercise.equipment)}
                </p>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {exercise.steps && exercise.steps.length > 0 && (
          <Card>
            <CardHeader title="PASO A PASO" />
            <CardBody>
              <ol className="space-y-2">
                {exercise.steps.map((step, i) => (
                  <li key={i} className="flex gap-3 text-sm text-stadio-gray-dark dark:text-white/70">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-stadio-red/10 text-xs font-bold text-stadio-red">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        )}

        <div className="space-y-5">
          {exercise.formCues && exercise.formCues.length > 0 && (
            <Card>
              <CardHeader title="CONSEJOS DE TÉCNICA" />
              <CardBody>
                <ul className="space-y-1.5">
                  {exercise.formCues.map((cue) => (
                    <li key={cue} className="flex gap-2 text-sm text-stadio-gray-dark dark:text-white/70">
                      <span className="text-stadio-green">✓</span> {cue}
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          )}
          {exercise.commonMistakes && exercise.commonMistakes.length > 0 && (
            <Card>
              <CardHeader title="ERRORES FRECUENTES" />
              <CardBody>
                <ul className="space-y-1.5">
                  {exercise.commonMistakes.map((mistake) => (
                    <li key={mistake} className="flex gap-2 text-sm text-stadio-gray-dark dark:text-white/70">
                      <span className="text-stadio-red">✕</span> {mistake}
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          )}
          {exercise.breathing && (
            <Card>
              <CardHeader title="RESPIRACIÓN" />
              <CardBody>
                <p className="text-sm text-stadio-gray-dark dark:text-white/70">{exercise.breathing}</p>
              </CardBody>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
