import { describe, expect, it } from "vitest";
import {
  createPromotion,
  deletePromotion,
  getPromotions,
  movePromotion,
  resetPromotions,
  togglePromotionFeatured,
  togglePromotionVisibility,
  updatePromotion,
} from "./promotionsStore";
import {
  isPromotionPublished,
  type Promotion,
} from "./promotions";
import {
  createPromotionCategory,
  deletePromotionCategory,
  getPromotionCategories,
  updatePromotionCategory,
} from "./promotionCategories";

const EXISTING_IDS = [
  "cross-training-prueba-gratis",
  "liga-padel-26-27",
  "entrenamientos-personales-grupales",
  "cross-training-socios",
  "escuela-adultos-padel",
  "escuela-adultos-tenis",
  "campus-stadio",
  "sincro-stadio",
  "technogym-checkup",
  "stadio-cross-training",
  "entrenamientos-personales",
  "clases-colectivas",
  "actividades-infantiles",
];

function testPromotion(overrides: Partial<Promotion> = {}): Promotion {
  return {
    id: "test-promotion",
    category: "offer",
    title: "Publicación de prueba",
    shortDescription: "Descripción corta",
    description: "Descripción completa",
    icon: getPromotions()[0].icon,
    visual: "from-stadio-red to-red-900",
    action: "info",
    actionLabel: "Ver detalles",
    featured: false,
    visible: true,
    adminStatus: "active",
    position: 99,
    conditions: [],
    notify: { canNotify: false },
    ...overrides,
  };
}

describe("promociones administrables", () => {
  it("conserva todas las publicaciones iniciales de Clientes", () => {
    resetPromotions();
    const ids = getPromotions().map((promotion) => promotion.id);
    for (const id of EXISTING_IDS) expect(ids).toContain(id);
  });

  it("mantiene como máximo una publicación destacada", () => {
    resetPromotions();
    togglePromotionFeatured("liga-padel-26-27");
    expect(getPromotions().filter((promotion) => promotion.featured)).toHaveLength(1);
    togglePromotionFeatured("campus-stadio");
    expect(getPromotions().filter((promotion) => promotion.featured)).toHaveLength(1);
    expect(getPromotions().find((promotion) => promotion.id === "campus-stadio")?.featured).toBe(true);

    const campus = getPromotions().find((promotion) => promotion.id === "campus-stadio")!;
    updatePromotion({ ...campus, featured: true });
    expect(getPromotions().filter((promotion) => promotion.featured)).toHaveLength(1);
    expect(getPromotions().find((promotion) => promotion.featured)?.id).toBe("campus-stadio");
  });

  it("permite crear, editar, ocultar y eliminar publicaciones", () => {
    resetPromotions();
    createPromotion(testPromotion());
    expect(getPromotions().some((promotion) => promotion.id === "test-promotion")).toBe(true);

    updatePromotion(testPromotion({ title: "Publicación editada", position: 0 }));
    expect(getPromotions().find((promotion) => promotion.id === "test-promotion")?.title).toBe("Publicación editada");

    togglePromotionVisibility("test-promotion");
    expect(getPromotions().find((promotion) => promotion.id === "test-promotion")?.visible).toBe(false);

    deletePromotion("test-promotion");
    expect(getPromotions().some((promotion) => promotion.id === "test-promotion")).toBe(false);

    const beforeMove = getPromotions()[0].id;
    movePromotion(beforeMove, 1);
    expect(getPromotions()[1].id).toBe(beforeMove);
  });

  it("permite crear categorías adicionales sin perder las originales", () => {
    const result = createPromotionCategory("Eventos especiales");
    expect(result.ok).toBe(true);
    expect(getPromotionCategories().some((category) => category.label === "Eventos especiales")).toBe(true);
    expect(getPromotionCategories().some((category) => category.id === "offer")).toBe(true);
    expect(createPromotionCategory("Eventos especiales").ok).toBe(false);
  });

  it("permite editar y eliminar categorías solo cuando no tienen publicaciones", () => {
    const created = createPromotionCategory("Categoría temporal");
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    expect(updatePromotionCategory(created.category.id, "Categoría renombrada").ok).toBe(true);
    expect(getPromotionCategories().find((category) => category.id === created.category.id)?.label).toBe("Categoría renombrada");

    createPromotion(testPromotion({ id: "promo-category-test", category: created.category.id }));
    expect(deletePromotionCategory(created.category.id).ok).toBe(false);

    deletePromotion("promo-category-test");
    expect(deletePromotionCategory(created.category.id).ok).toBe(true);
    expect(getPromotionCategories().some((category) => category.id === created.category.id)).toBe(false);
  });

  it("oculta borradores y desactivadas en la sección de clientes", () => {
    resetPromotions();
    const current = getPromotions()[0];
    updatePromotion({ ...current, adminStatus: "draft" });
    expect(isPromotionPublished(getPromotions()[0])).toBe(false);
    updatePromotion({ ...current, adminStatus: "disabled" });
    expect(isPromotionPublished(getPromotions()[0])).toBe(false);
    updatePromotion({ ...current, adminStatus: "active", visible: true });
    expect(isPromotionPublished(getPromotions()[0])).toBe(true);
  });
});
