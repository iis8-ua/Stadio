import { useEffect, useState } from "react";
import type { CatalogExercise } from "../../types";
import { exerciseCatalog } from "../../data/exerciseCatalog";

/**
 * Catálogo de ejercicios: intenta la API en vivo y, si no está disponible,
 * usa el respaldo local (`data/exerciseCatalog.ts`).
 */
const API_URL = "/api/v1/exercises?limit=500";

let cache: CatalogExercise[] | null = null;
let inflight: Promise<CatalogExercise[]> | null = null;

/** Índice de la versión en español (el catálogo local está traducido). */
const SPANISH_BY_ID = new Map(exerciseCatalog.map((e) => [e.id, e]));

/** Sustituye el texto inglés que devuelve la API por la versión en español. */
function localize(list: CatalogExercise[]): CatalogExercise[] {
  return list.map((e) => SPANISH_BY_ID.get(e.id) ?? e);
}

async function fetchCatalog(): Promise<CatalogExercise[]> {
  const res = await fetch(API_URL);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = (await res.json()) as { data?: CatalogExercise[] };
  if (!json.data || json.data.length === 0) throw new Error("Catálogo vacío");
  return json.data;
}

/** Devuelve el catálogo (API primero, respaldo local si falla). Cacheado. */
export function loadCatalog(): Promise<CatalogExercise[]> {
  if (cache) return Promise.resolve(cache);
  if (!inflight) {
    inflight = fetchCatalog()
      .then((data) => {
        cache = localize(data);
        return cache;
      })
      .catch(() => {
        cache = exerciseCatalog;
        return exerciseCatalog;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

/** Catálogo local de forma síncrona (para consumidores que no pueden ser async). */
export function getLocalCatalog(): CatalogExercise[] {
  return exerciseCatalog;
}

export interface CatalogState {
  exercises: CatalogExercise[];
  loading: boolean;
  source: "api" | "local";
}

/** Hook de React que carga el catálogo y expone su estado. */
export function useCatalog(): CatalogState {
  const [state, setState] = useState<CatalogState>(() =>
    cache ? { exercises: cache, loading: false, source: "api" } : { exercises: [], loading: true, source: "local" }
  );

  useEffect(() => {
    let active = true;
    loadCatalog().then((data) => {
      if (!active) return;
      setState({
        exercises: data,
        loading: false,
        source: data === exerciseCatalog ? "local" : "api",
      });
    });
    return () => {
      active = false;
    };
  }, []);

  return state;
}
