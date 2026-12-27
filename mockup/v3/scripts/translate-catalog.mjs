import fs from "node:fs";

/**
 * Genera `src/data/exerciseCatalog.ts` a partir del catálogo inglés local
 * `data/exercises.en.json`, aplicando la memoria de traducción local
 * `data/translations.es.json`.
 *
 * No usa APIs externas ni claves: toda la traducción está en local.
 *
 * Uso:
 *   node scripts/translate-catalog.mjs
 *   npm run translate:exercises
 *
 * - Si un ejercicio o texto nuevo no está en la memoria, se conserva el texto
 *   en inglés y se avisa por consola para traducirlo y añadirlo a la memoria.
 * - Los campos técnicos (bodyPart, target, equipment, difficulty, aliases,
 *   medios, etc.) se copian tal cual del JSON inglés.
 */

const INPUT = "data/exercises.en.json";
const MEMORY = "data/translations.es.json";
const OUTPUT = "src/data/exerciseCatalog.ts";

function readJson(path) {
  if (!fs.existsSync(path)) {
    throw new Error(`No existe ${path}`);
  }
  return JSON.parse(fs.readFileSync(path, "utf8"));
}

function cap(value) {
  return typeof value === "string" && value.length > 0
    ? value.charAt(0).toUpperCase() + value.slice(1)
    : value;
}

function translateArray(englishValues, memoryValues) {
  if (!Array.isArray(englishValues)) return [];
  return englishValues.map((value, index) => {
    if (typeof value !== "string" || !value.trim()) return "";
    if (Array.isArray(memoryValues)) {
      const translated = memoryValues[index];
      if (typeof translated === "string" && translated.trim()) return translated;
    }
    return value;
  });
}

function main() {
  const english = readJson(INPUT);
  const memory = readJson(MEMORY);
  if (!Array.isArray(english)) throw new Error(`${INPUT} debe ser un array de ejercicios`);

  let missingEntries = 0;
  let missingFields = 0;
  const missingIds = [];

  const spanish = english.map((ex) => {
    const tr = memory[ex.id];
    if (!tr) {
      missingEntries += 1;
      missingIds.push(ex.id);
    }
    const pick = (field) => {
      if (tr && typeof tr[field] === "string" && tr[field].trim()) return tr[field];
      if (ex[field]) missingFields += 1;
      return ex[field];
    };
    const pickArray = (field) => {
      if (tr && Array.isArray(tr[field])) return translateArray(ex[field] ?? [], tr[field]);
      if (Array.isArray(ex[field]) && ex[field].length > 0) missingFields += 1;
      return translateArray(ex[field] ?? [], []);
    };

    const name = pick("name");
    const shortDescription = pick("shortDescription");
    const instructions = pick("instructions");
    const steps = pickArray("steps").filter(Boolean);
    const formCues = pickArray("formCues").filter(Boolean);
    const commonMistakes = pickArray("commonMistakes").filter(Boolean);
    const breathing = pick("breathing");

    return {
      id: ex.id,
      name: cap(name || ex.name),
      aliases: ex.aliases ?? [],
      bodyPart: ex.bodyPart,
      target: ex.target,
      secondaryMuscles: ex.secondaryMuscles ?? [],
      equipment: ex.equipment,
      equipments: ex.equipments,
      muscleGroup: ex.muscleGroup,
      difficulty: ex.difficulty,
      compound: ex.compound,
      unilateral: ex.unilateral,
      shortDescription: shortDescription ? cap(shortDescription) : undefined,
      instructions: instructions || ex.instructions,
      steps,
      formCues,
      commonMistakes,
      breathing: breathing || undefined,
      gif: ex.gif,
    };
  });

  const header = `import type { CatalogExercise } from "../types";\n\n/**\n * Catálogo unificado de ejercicios (free-exercise-db + ExerciseDB, ${spanish.length} ejercicios).\n * Generado con \`scripts/translate-catalog.mjs\` usando data/exercises.en.json y\n * la memoria local data/translations.es.json (sin APIs externas).\n */\nexport const exerciseCatalog: CatalogExercise[] = [\n`;
  const body = spanish.map((e) => "  " + JSON.stringify(e) + ",").join("\n");
  fs.writeFileSync(OUTPUT, header + body + "\n];\n");

  console.log(`Entrada: ${INPUT} (${english.length} ejercicios)`);
  console.log(`Memoria local: ${MEMORY} (${Object.keys(memory).length} ejercicios)`);
  console.log(`Salida: ${OUTPUT} (${spanish.length} ejercicios)`);
  if (missingEntries > 0 || missingFields > 0) {
    console.warn(
      `Aviso: ${missingEntries} ejercicios sin entrada en la memoria española y ${missingFields} campos sin traducir; se mantuvo el inglés en esos textos.`
    );
    if (missingIds.length > 0) {
      console.warn(`IDs sin memoria: ${missingIds.slice(0, 20).join(", ")}${missingIds.length > 20 ? "..." : ""}`);
    }
  } else {
    console.log("Todos los textos visibles salieron de la memoria local.");
  }
}

main();
