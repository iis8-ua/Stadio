import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Heart, Search, SlidersHorizontal } from "lucide-react";
import { Card, CardBody } from "../../components/Card";
import { Input, Select } from "../../components/Input";
import { Button } from "../../components/Button";
import { Badge } from "../../components/Badge";
import { EmptyState } from "../../components/EmptyState";
import { ExerciseCard } from "../../components/ExerciseCard";
import { useCatalog } from "../../features/exercises/exerciseApi";
import { toggleFavorite, useFavorites } from "../../features/exercises/favorites";
import {
  DIFFICULTY_ORDER,
  MUSCLE_ORDER,
  equipmentLabel,
  muscleGroupOf,
} from "../../features/exercises/labels";
import type { ExerciseDifficulty } from "../../types";

const PAGE_SIZE = 24;

const DIFFICULTIES: { value: string; label: string }[] = [
  { value: "Todas", label: "Todas" },
  { value: "beginner", label: "Principiante" },
  { value: "intermediate", label: "Intermedio" },
  { value: "advanced", label: "Avanzado" },
];

export function ClientExerciseLibrary({
  embedded = false,
  basePath = "/client/exercises",
}: {
  embedded?: boolean;
  basePath?: string;
}) {
  const navigate = useNavigate();
  const { exercises, loading } = useCatalog();
  const favorites = useFavorites();

  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState("Todos");
  const [equipment, setEquipment] = useState("Todos");
  const [difficulty, setDifficulty] = useState("Todas");
  const [type, setType] = useState("Todos");
  const [sort, setSort] = useState("name");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [visible, setVisible] = useState(PAGE_SIZE);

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
      if (onlyFavorites && !favorites.includes(e.id)) return false;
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
            DIFFICULTY_ORDER[b.difficulty as ExerciseDifficulty] ||
          a.name.localeCompare(b.name, "es")
        );
      }
      return a.name.localeCompare(b.name, "es");
    });
  }, [exercises, query, muscle, equipment, difficulty, type, sort, onlyFavorites, favorites]);

  const shown = filtered.slice(0, visible);

  const resetFilters = () => {
    setQuery("");
    setMuscle("Todos");
    setEquipment("Todos");
    setDifficulty("Todas");
    setType("Todos");
    setSort("name");
    setOnlyFavorites(false);
    setVisible(PAGE_SIZE);
  };

  return (
    <div className="space-y-5">
      <div className={`flex flex-col gap-3 sm:flex-row sm:items-center ${embedded ? "sm:justify-end" : "sm:justify-between"}`}>
        {!embedded && (
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
              Biblioteca de ejercicios
            </h1>
            <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
              Explora, filtra y aprende la técnica de cada ejercicio con vídeos demostrativos.
            </p>
          </div>
        )}
        <Button
          variant={onlyFavorites ? "primary" : "secondary"}
          onClick={() => {
            setOnlyFavorites((v) => !v);
            setVisible(PAGE_SIZE);
          }}
        >
          <Heart size={16} fill={onlyFavorites ? "currentColor" : "none"} /> FAVORITOS
        </Button>
      </div>

      <Card>
        <CardBody className="space-y-3">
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

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
                  {d.value === "Todas" ? "Dificultad · Todas" : d.label}
                </option>
              ))}
            </Select>

            <Select value={type} onChange={(e) => { setType(e.target.value); setVisible(PAGE_SIZE); }} aria-label="Tipo de ejercicio">
              <option value="Todos">Tipo · Todos</option>
              <option value="Compuesto">Compuesto</option>
              <option value="Unilateral">Unilateral</option>
            </Select>

            <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Ordenar">
              <option value="name">Ordenar por nombre</option>
              <option value="difficulty">Ordenar por dificultad</option>
            </Select>

            <Button variant="ghost" onClick={resetFilters}>
              Limpiar filtros
            </Button>
          </div>

          <div className="flex items-center justify-between border-t border-gray-100 pt-3 dark:border-white/10">
            <p className="text-xs text-stadio-gray dark:text-white/40">
              {filtered.length} {filtered.length === 1 ? "ejercicio" : "ejercicios"}
              {onlyFavorites ? " en favoritos" : ""}
            </p>
            {!loading && (
              <Badge variant="neutral">Catálogo</Badge>
            )}
          </div>
        </CardBody>
      </Card>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-56 animate-pulse rounded-2xl bg-stadio-gray-light dark:bg-white/5" />
          ))}
        </div>
      ) : shown.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              title="No hay ejercicios que coincidan"
              message="Prueba a cambiar o limpiar los filtros."
            />
          </CardBody>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {shown.map((e) => (
              <ExerciseCard
                key={e.id}
                exercise={e}
                favorite={favorites.includes(e.id)}
                onToggleFavorite={toggleFavorite}
                onOpen={(id) => navigate(`${basePath}/${id}`)}
              />
            ))}
          </div>

          {filtered.length > shown.length && (
            <div className="flex justify-center">
              <Button variant="secondary" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                Cargar más ({shown.length}/{filtered.length})
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
