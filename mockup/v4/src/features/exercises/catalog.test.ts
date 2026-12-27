import { describe, expect, it } from "vitest";
import { exerciseCatalog } from "../../data/exerciseCatalog";
import { bodyPartLabel, equipmentLabel, targetLabel } from "./labels";

describe("catálogo unificado de ejercicios", () => {
  it("conserva los ejercicios históricos y añade ExerciseDB sin duplicar IDs", () => {
    const legacy = exerciseCatalog.filter((exercise) => !exercise.id.startsWith("edb-"));
    const exercisedb = exerciseCatalog.filter((exercise) => exercise.id.startsWith("edb-"));
    expect(legacy).toHaveLength(317);
    expect(exercisedb).toHaveLength(1155);
    expect(exerciseCatalog).toHaveLength(1472);
    expect(new Set(exerciseCatalog.map((exercise) => exercise.id)).size).toBe(exerciseCatalog.length);
    expect(legacy.some((exercise) => exercise.id === "0025")).toBe(true);
    expect(legacy.some((exercise) => exercise.id === "drv-triceps-dips")).toBe(true);
  });

  it("completa los campos de ExerciseDB y referencia GIFs locales", () => {
    const exercisedb = exerciseCatalog.filter((exercise) => exercise.id.startsWith("edb-"));
    for (const exercise of exercisedb) {
      expect(exercise.name).toBeTruthy();
      expect(exercise.bodyPart).toBeTruthy();
      expect(exercise.target).toBeTruthy();
      expect(exercise.equipment).toBeTruthy();
      expect(exercise.difficulty).toMatch(/^(beginner|intermediate|advanced)$/);
      expect(exercise.steps?.length).toBeGreaterThan(0);
      expect(exercise.steps?.some((step) => /^Step\s*:/i.test(step))).toBe(false);
      expect(exercise.formCues?.length).toBeGreaterThan(0);
      expect(exercise.commonMistakes?.length).toBeGreaterThan(0);
      expect(exercise.breathing).toBeTruthy();
      expect(exercise.gif).toBe(`/exercises/gifs/${exercise.id.slice(4)}.gif`);
      expect("videos" in exercise).toBe(false);
      expect("thumbnails" in exercise).toBe(false);
    }
  });

  it("empareja los ejercicios históricos exactos con su GIF local", () => {
    const benchPress = exerciseCatalog.find((exercise) => exercise.id === "0025");
    expect(benchPress?.name).toBe("Press de banca con barra");
    expect(benchPress?.gif).toBe("/exercises/gifs/EIeI8Vf.gif");
    expect("videos" in (benchPress ?? {})).toBe(false);
    expect("thumbnails" in (benchPress ?? {})).toBe(false);
  });

  it("no contiene caracteres de control ni términos problemáticos en las traducciones", () => {
    const allText = exerciseCatalog.flatMap((exercise) =>
      [
        exercise.name,
        exercise.shortDescription ?? "",
        exercise.instructions ?? "",
        exercise.breathing ?? "",
        ...(exercise.steps ?? []),
        ...(exercise.formCues ?? []),
        ...(exercise.commonMistakes ?? []),
      ].join(" ")
    );
    const hasControlCharacter = allText.some((text) =>
      [...text].some((char) => {
        const code = char.charCodeAt(0);
        return (code >= 0 && code <= 8) || code === 11 || code === 12 || (code >= 14 && code <= 31);
      })
    );
    expect(hasControlCharacter).toBe(false);
    for (const forbidden of ["campanilla", "maletero", "baúl", "herrería", "estera", "6 pulgadas", "rasguño"]) {
      expect(allText.some((text) => text.toLowerCase().includes(forbidden))).toBe(false);
    }
  });

  it("traduce las nuevas etiquetas de filtros", () => {
    expect(bodyPartLabel("neck")).toBe("Cuello");
    expect(equipmentLabel("bodyweight")).toBe("Peso corporal");
    expect(equipmentLabel("resistance band")).toBe("Banda elástica");
    expect(targetLabel("latissimus dorsi")).toBe("Dorsal ancho");
    expect(targetLabel("serratus anterior")).toBe("Serrato anterior");
  });
});
