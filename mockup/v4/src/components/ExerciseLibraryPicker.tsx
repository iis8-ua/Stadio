import { useMemo, useState } from "react";
import { ArrowLeft, Plus, Search, SlidersHorizontal } from "lucide-react";
import { Modal } from "./Modal";
import { Button } from "./Button";
import { Input, Select } from "./Input";
import { EmptyState } from "./EmptyState";
import { ExerciseCard } from "./ExerciseCard";
import { ExerciseDetailBody } from "./ExerciseDetailBody";
import { useCatalog } from "../features/exercises/exerciseApi";
import { toExercise } from "../features/exercises/catalog";
import {
  DIFFICULTY_ORDER,
  MUSCLE_ORDER,
  equipmentLabel,
  muscleGroupOf,
} from "../features/exercises/labels";
import type { CatalogExercise, Exercise, ExerciseDifficulty } from "../types";

interface ExerciseLibraryPickerProps {
  open: boolean;
  onClose: () => void;
  onSelect: (exercise: Exercise) => void;
}

const PAGE_SIZE = 24;

const DIFFICULTIES: { value: string; label: string }[] = [
  { value: "Todas", label: "Dificultad · Todas" },
  { value: "beginner", label: "Principiante" },
  { value: "intermediate", label: "Intermedio" },
  { value: "advanced", label: "Avanzado" },
];

export function ExerciseLibraryPicker({ open, onClose, onSelect }: ExerciseLibraryPickerProps) {
  const { exercises, loading } = useCatalog();

  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState("Todos");
  const [equipment, setEquipment] = useState("Todos");
  const [difficulty, setDifficulty] = useState("Todas");
  const [type, setType] = useState("Todos");
  const [sort, setSort] = useState("name");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [detail, setDetail] = useState<CatalogExercise | null>(null);

  const muscles = useMemo(() => {
    const present = new Set(exercises.map(muscleGroupOf));
    const ordered = MUSCLE_ORDER.filter((m) => present.has(m));
    const rest = [...present].filter((m) => !MUSCLE_ORDER.includes(m)).sort((a, b) => a.localeCompare(b, "es"));
    return ["Todos", ...ordered, ...rest];
  }, [exercises]);

  const equipments = useMemo(() => {
    const present = new Set(exercises.map((e) => e.equipment).filter(Boolean));
    return ["Todos", ...[...present].sort((a, b) => equipmentLabel(a).localeCompare(equipmentLabel(b), "es"))];
  }, [exercises]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = exercises.filter((e) => {
      if (muscle !== "Todos" && muscleGroupOf(e) !== muscle) return false;
      if (equipment !== "Todos" && e.equipment !== equipment) return false;
      if (difficulty !== "Todas" && e.difficulty !== difficulty) return false;
      if (type === "Compuesto" && !e.compound) return false;
      if (type === "Unilateral" && !e.unilateral) return false;
      if (q) {
        const haystack = `${e.name} ${(e.aliases ?? []).join(" ")}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
    return list.sort((a, b) => {
      if (sort === "difficulty") {
        return (
          DIFFICULTY_ORDER[a.difficulty as ExerciseDifficulty] -
            DIFFICULTY_ORDER[b.difficulty as ExerciseDifficulty] || a.name.localeCompare(b.name, "es")
        );
      }
      return a.name.localeCompare(b.name, "es");
    });
  }, [exercises, query, muscle, equipment, difficulty, type, sort]);

  const shown = filtered.slice(0, visible);

  const close = () => {
    setQuery("");
    setMuscle("Todos");
    setEquipment("Todos");
    setDifficulty("Todas");
    setType("Todos");
    setSort("name");
    setVisible(PAGE_SIZE);
    setDetail(null);
    onClose();
  };

  const add = (exercise: CatalogExercise) => {
    onSelect(toExercise(exercise));
    close();
  };

  return (
    <Modal open={open} onClose={close} title="Biblioteca de ejercicios">
      {detail ? (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setDetail(null)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-stadio-gray-dark hover:text-stadio-red dark:text-white/60 dark:hover:text-red-300"
          >
            <ArrowLeft size={16} /> Volver a la búsqueda
          </button>

          <ExerciseDetailBody
            exercise={detail}
            action={
              <Button className="w-full" onClick={() => add(detail)}>
                <Plus size={16} /> AÑADIR A LA RUTINA
              </Button>
            }
          />
        </div>
      ) : (
        <div className="space-y-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray" />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisible(PAGE_SIZE);
              }}
              placeholder="Buscar por nombre del ejercicio..."
              aria-label="Buscar ejercicio"
              className="pl-9"
            />
          </div>

          <div className="flex items-center gap-2 text-xs font-bold text-stadio-gray">
            <SlidersHorizontal size={14} />
            <span className="uppercase tracking-wide">Filtros</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Select value={muscle} onChange={(e) => { setMuscle(e.target.value); setVisible(PAGE_SIZE); }} aria-label="Grupo muscular">
              {muscles.map((m) => (
                <option key={m} value={m}>
                  {m === "Todos" ? "Grupo muscular · Todos" : m}
                </option>
              ))}
            </Select>
            <Select value={equipment} onChange={(e) => { setEquipment(e.target.value); setVisible(PAGE_SIZE); }} aria-label="Equipamiento">
              {equipments.map((eq) => (
                <option key={eq} value={eq}>
                  {eq === "Todos" ? "Equipamiento · Todos" : equipmentLabel(eq)}
                </option>
              ))}
            </Select>
            <Select value={difficulty} onChange={(e) => { setDifficulty(e.target.value); setVisible(PAGE_SIZE); }} aria-label="Dificultad">
              {DIFFICULTIES.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </Select>
            <Select value={type} onChange={(e) => { setType(e.target.value); setVisible(PAGE_SIZE); }} aria-label="Tipo de ejercicio">
              <option value="Todos">Tipo · Todos</option>
              <option value="Compuesto">Compuesto</option>
              <option value="Unilateral">Unilateral</option>
            </Select>
            <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Ordenar" className="col-span-2">
              <option value="name">Ordenar por nombre</option>
              <option value="difficulty">Ordenar por dificultad</option>
            </Select>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-40 animate-pulse rounded-2xl bg-stadio-gray-light dark:bg-white/5" />
              ))}
            </div>
          ) : shown.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 p-8 dark:border-white/15">
              <EmptyState title="No hay ejercicios que coincidan" message="Prueba a cambiar los filtros." />
            </div>
          ) : (
            <>
              <p className="text-xs text-stadio-gray dark:text-white/40">
                {filtered.length} {filtered.length === 1 ? "ejercicio" : "ejercicios"}
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {shown.map((e) => (
                  <ExerciseCard key={e.id} exercise={e} favorite={false} onOpen={() => setDetail(e)} />
                ))}
              </div>
              {filtered.length > shown.length && (
                <div className="flex justify-center">
                  <Button variant="secondary" size="sm" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                    Cargar más ({shown.length}/{filtered.length})
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
