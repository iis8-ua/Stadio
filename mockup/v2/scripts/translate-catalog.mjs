import fs from "node:fs";

/**
 * Traduce el catálogo de ejercicios (inglés → español) y reescribe
 * `src/data/exerciseCatalog.ts` con los textos en español.
 *
 * Uso:
 *   node scripts/translate-catalog.mjs
 *
 * - Origen: el propio `src/data/exerciseCatalog.ts` (debe estar en inglés).
 * - Traducción: endpoint público de Google (sin clave).
 * - Sólo se traduce el texto visible (nombre, descripción, instrucciones,
 *   pasos, consejos, errores y respiración). Los campos técnicos (bodyPart,
 *   target, equipment, difficulty) se traducen en la app con `labels.ts`.
 */

const SRC = "src/data/exerciseCatalog.ts";
const ENDPOINT = "https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=es";
const MAX_BATCH_ITEMS = 40;
const MAX_BATCH_CHARS = 4000;

function readEnglishCatalog(path) {
  const raw = fs.readFileSync(path, "utf8");
  const eq = raw.indexOf("= [");
  const start = raw.indexOf("[", eq);
  const end = raw.lastIndexOf("]");
  if (start === -1 || end === -1) throw new Error("Formato inesperado del catálogo");
  return raw
    .slice(start + 1, end)
    .split("\n")
    .map((line) => line.trim().replace(/,$/, ""))
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

async function translateBatch(texts) {
  const body = new URLSearchParams();
  for (const t of texts) body.append("q", t);
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const arr = Array.isArray(json) ? json : [json];
      if (arr.length !== texts.length) throw new Error(`Esperados ${texts.length}, recibidos ${arr.length}`);
      return arr.map((v) => (typeof v === "string" ? v : String(v ?? "")));
    } catch (err) {
      if (attempt === 4) throw err;
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
    }
  }
  return texts;
}

async function translateAll(flat) {
  const out = new Array(flat.length);
  let i = 0;
  let done = 0;
  while (i < flat.length) {
    const batch = [];
    let chars = 0;
    while (i < flat.length && batch.length < MAX_BATCH_ITEMS && chars < MAX_BATCH_CHARS) {
      batch.push({ index: i, text: flat[i] });
      chars += flat[i].length;
      i++;
    }
    const translated = await translateBatch(batch.map((b) => b.text));
    batch.forEach((b, k) => {
      out[b.index] = translated[k];
    });
    done += batch.length;
    process.stdout.write(`\rTraducidos ${done}/${flat.length}   `);
    await new Promise((r) => setTimeout(r, 150));
  }
  process.stdout.write("\n");
  return out;
}

const english = readEnglishCatalog(SRC);
console.log(`Catálogo de origen: ${english.length} ejercicios`);

// Recoge todas las cadenas a traducir (sólo texto visible).
const jobs = [];
const flat = [];
const push = (value, apply) => {
  if (typeof value === "string" && value.trim()) {
    flat.push(value);
    jobs.push({ index: flat.length - 1, apply });
  } else {
    apply("");
  }
};

const staged = english.map((e) => {
  const s = { name: "", shortDescription: "", instructions: "", steps: [], formCues: [], commonMistakes: [], breathing: "" };
  push(e.name, (v) => (s.name = v));
  push(e.shortDescription, (v) => (s.shortDescription = v));
  push(e.instructions, (v) => (s.instructions = v));
  s.steps = (e.steps ?? []).map((x, i) => {
    push(x, (v) => (s.steps[i] = v));
    return "";
  });
  s.formCues = (e.formCues ?? []).map((x, i) => {
    push(x, (v) => (s.formCues[i] = v));
    return "";
  });
  s.commonMistakes = (e.commonMistakes ?? []).map((x, i) => {
    push(x, (v) => (s.commonMistakes[i] = v));
    return "";
  });
  push(e.breathing, (v) => (s.breathing = v));
  return s;
});

const translated = await translateAll(flat);
jobs.forEach((j) => j.apply(translated[j.index]));

function cap(value) {
  return typeof value === "string" && value.length > 0 ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

const spanish = english.map((e, idx) => {
  const s = staged[idx];
  return {
    id: e.id,
    name: cap(s.name || e.name),
    aliases: e.aliases ?? [],
    bodyPart: e.bodyPart,
    target: e.target,
    secondaryMuscles: e.secondaryMuscles ?? [],
    equipment: e.equipment,
    muscleGroup: e.muscleGroup,
    difficulty: e.difficulty,
    compound: e.compound,
    unilateral: e.unilateral,
    shortDescription: s.shortDescription ? cap(s.shortDescription) : undefined,
    instructions: s.instructions || e.instructions,
    steps: s.steps.filter(Boolean),
    formCues: s.formCues.filter(Boolean),
    commonMistakes: s.commonMistakes.filter(Boolean),
    breathing: s.breathing || undefined,
    videos: e.videos,
    thumbnails: e.thumbnails,
  };
});

const header = `import type { CatalogExercise } from "../types";\n\n/**\n * Catálogo de ejercicios (free-exercise-db, ${spanish.length} ejercicios) con los textos en español.\n * Generado con \`scripts/translate-catalog.mjs\`. Sirve además de respaldo local si la API no está disponible.\n */\nexport const exerciseCatalog: CatalogExercise[] = [\n`;
const body = spanish.map((e) => "  " + JSON.stringify(e) + ",").join("\n");
fs.writeFileSync(SRC, header + body + "\n];\n");
console.log(`Escrito ${SRC} (${spanish.length} ejercicios en español)`);
