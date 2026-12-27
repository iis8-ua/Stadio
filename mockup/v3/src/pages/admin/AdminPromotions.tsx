import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Check,
  Pencil,
  Plus,
  Search,
  Star,
  Tags,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { Confirmation } from "../../components/Confirmation";
import { EmptyState } from "../../components/EmptyState";
import { Field, Input, Select, Textarea } from "../../components/Input";
import { Modal } from "../../components/Modal";
import { ImageUrlInput } from "../../components/ImageUrlInput";
import { useToast } from "../../hooks/useToast";
import { appendAudit } from "../../features/settings/auditLog";
import {
  ADMIN_STATUS_LABEL,
  periodLabel,
  promotionAdminStatus,
  type Promotion,
  type PromotionAdminStatus,
} from "../../features/promotions/promotions";
import {
  createPromotionCategory,
  deletePromotionCategory,
  promotionCategoryLabel,
  promotionCategoryUsage,
  updatePromotionCategory,
  usePromotionCategories,
  type PromotionCategoryConfig,
} from "../../features/promotions/promotionCategories";
import {
  CATEGORY_ICON,
  CATEGORY_VISUAL,
  createPromotion,
  deletePromotion,
  movePromotion,
  togglePromotionFeatured,
  togglePromotionVisibility,
  updatePromotion,
  usePromotions,
} from "../../features/promotions/promotionsStore";

const STATUSES: PromotionAdminStatus[] = ["draft", "scheduled", "active", "finished", "disabled"];
const ACTION_OPTIONS = ["Ver promoción", "Ver detalles", "Más información", "Inscribirse", "Consultar disponibilidad"];
const BADGE_OPTIONS = [
  "Promoción vigente",
  "Inscripciones abiertas",
  "Inscripciones abiertas hasta una fecha determinada",
  "Ventaja para socios",
  "Plazas disponibles",
  "Temporada 26-27",
  "Servicio disponible",
  "Disponible",
  "Información y próximas convocatorias",
];

let promotionSequence = 0;

function nextPromotionId(existing: Promotion[]): string {
  let id = "";
  do {
    promotionSequence += 1;
    id = `promo-${promotionSequence}`;
  } while (existing.some((promotion) => promotion.id === id));
  return id;
}

function emptyPromotion(position: number): Promotion {
  return {
    id: "",
    category: "offer",
    title: "",
    shortDescription: "",
    description: "",
    icon: CATEGORY_ICON.offer,
    visual: CATEGORY_VISUAL.offer,
    action: "info",
    actionLabel: "Ver detalles",
    external: false,
    featured: false,
    visible: true,
    adminStatus: "draft",
    position,
    conditions: [],
    notify: { canNotify: false },
  };
}

function imageFor(promotion: Promotion): string | undefined {
  return promotion.image;
}

export function AdminPromotions() {
  const promotions = usePromotions();
  const categories = usePromotionCategories();
  const navigate = useNavigate();
  const { notify } = useToast();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [draft, setDraft] = useState<Promotion | null>(null);
  const [detail, setDetail] = useState<Promotion | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Promotion | null>(null);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState("");
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState<PromotionCategoryConfig | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const sorted = useMemo(
    () => [...promotions].sort((a, b) => (a.position ?? 0) - (b.position ?? 0)),
    [promotions]
  );
  const filtered = sorted
    .filter((promotion) => promotion.title.toLowerCase().includes(query.trim().toLowerCase()))
    .filter((promotion) => category === "all" || promotion.category === category)
    .filter((promotion) => status === "all" || promotionAdminStatus(promotion) === status);
  const featured = promotions.find((promotion) => promotion.featured);

  const createCategory = () => {
    const result = createPromotionCategory(categoryName);
    if (!result.ok) {
      setCategoryError(result.error);
      return;
    }
    setCategoryName("");
    setCategoryError("");
    notify(`Categoría "${result.category.label}" creada`, "success");
  };

  const closeCategoryManager = () => {
    setCategoryOpen(false);
    setCategoryName("");
    setCategoryError("");
    setEditingCategoryId(null);
    setEditingCategoryName("");
  };

  const startEditCategory = (category: PromotionCategoryConfig) => {
    setEditingCategoryId(category.id);
    setEditingCategoryName(category.label);
    setCategoryError("");
  };

  const saveCategoryEdit = () => {
    if (!editingCategoryId) return;
    const result = updatePromotionCategory(editingCategoryId, editingCategoryName);
    if (!result.ok) {
      setCategoryError(result.error);
      return;
    }
    setEditingCategoryId(null);
    setEditingCategoryName("");
    setCategoryError("");
    notify("Categoría actualizada", "success");
  };

  const requestDeleteCategory = (category: PromotionCategoryConfig) => {
    const usage = promotionCategoryUsage(category.id);
    if (usage > 0) {
      setCategoryError(
        `No se puede eliminar "${category.label}": hay ${usage} ${usage === 1 ? "publicación asociada" : "publicaciones asociadas"}.`
      );
      return;
    }
    setCategoryError("");
    setDeleteCategoryTarget(category);
  };

  const confirmDeleteCategory = () => {
    if (!deleteCategoryTarget) return;
    const result = deletePromotionCategory(deleteCategoryTarget.id);
    if (!result.ok) {
      setCategoryError(result.error);
      setDeleteCategoryTarget(null);
      return;
    }
    if (category === deleteCategoryTarget.id) setCategory("all");
    notify("Categoría eliminada", "info");
    setDeleteCategoryTarget(null);
  };

  const openNew = () => {
    setErrors([]);
    setDraft(emptyPromotion(promotions.length));
  };

  const openEdit = (promotion: Promotion) => {
    setErrors([]);
    setDraft({
      ...promotion,
      conditions: [...(promotion.conditions ?? [])],
      notify: { ...promotion.notify },
    });
  };

  const closeEditor = () => {
    setDraft(null);
    setErrors([]);
  };

  const updateDraft = (patch: Partial<Promotion>) => {
    setDraft((current) => (current ? { ...current, ...patch } : current));
  };

  const validate = (promotion: Promotion): string[] => {
    const next: string[] = [];
    if (!promotion.title.trim()) next.push("El título es obligatorio.");
    if (!promotion.shortDescription.trim()) next.push("La descripción corta es obligatoria.");
    if (!promotion.description.trim()) next.push("La descripción completa es obligatoria.");
    if (promotion.startDate && promotion.endDate && promotion.startDate > promotion.endDate) {
      next.push("La fecha de inicio no puede ser posterior a la fecha de fin.");
    }
    if (promotion.href?.trim()) {
      if (promotion.external && !/^https?:\/\//i.test(promotion.href.trim())) {
        next.push("Un enlace externo debe empezar por http:// o https://.");
      }
      if (!promotion.external && !promotion.href.trim().startsWith("/")) {
        next.push("El destino interno debe empezar por /.");
      }
    }
    if (promotion.adminStatus === "scheduled" && !promotion.startDate) {
      next.push("Una publicación programada necesita fecha de inicio.");
    }
    return next;
  };

  const save = () => {
    if (!draft) return;
    const nextErrors = validate(draft);
    setErrors(nextErrors);
    if (nextErrors.length > 0) return;
    const next: Promotion = {
      ...draft,
      id: draft.id || nextPromotionId(promotions),
      title: draft.title.trim(),
      shortDescription: draft.shortDescription.trim(),
      description: draft.description.trim(),
      icon: CATEGORY_ICON[draft.category] ?? CATEGORY_ICON.offer,
      visual: draft.visual || CATEGORY_VISUAL[draft.category] || CATEGORY_VISUAL.offer,
      conditions: (draft.conditions ?? []).map((condition) => condition.trim()).filter(Boolean),
      image: draft.image?.trim() || undefined,
      href: draft.href?.trim() || undefined,
      badgeLabel: draft.badgeLabel?.trim() || undefined,
      dateLabel: draft.dateLabel?.trim() || undefined,
      complementaryInfo: draft.complementaryInfo?.trim() || undefined,
      importantDates: draft.importantDates?.trim() || undefined,
      contact: draft.contact?.trim() || undefined,
      registration: draft.registration?.trim() || undefined,
    };
    if (draft.id) {
      updatePromotion(next);
      appendAudit("Promociones", `Actualización de la publicación ${next.title}.`, next.title);
      notify("Publicación actualizada", "success");
    } else {
      createPromotion(next);
      appendAudit("Promociones", `Creación de la publicación ${next.title}.`, next.title);
      notify("Publicación creada", "success");
    }
    closeEditor();
  };

  const toggleFeatured = (promotion: Promotion) => {
    togglePromotionFeatured(promotion.id);
    notify(
      promotion.featured
        ? "Publicación retirada de destacados"
        : "Publicación marcada como destacada",
      "info"
    );
  };

  const toggleVisibility = (promotion: Promotion) => {
    togglePromotionVisibility(promotion.id);
    notify(
      promotion.visible === false ? "Publicación visible de nuevo" : "Publicación ocultada",
      "info"
    );
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    deletePromotion(deleteTarget.id);
    appendAudit("Promociones", `Eliminación de la publicación ${deleteTarget.title}.`, deleteTarget.title);
    notify("Publicación eliminada", "info");
    setDeleteTarget(null);
  };

  return (
    <>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">Promociones</h1>
            <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
              Contenidos que aparecen en la sección de promociones de Clientes
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setCategoryOpen(true)}><Tags size={16} /> CATEGORÍAS</Button>
            <Button onClick={openNew}><Plus size={16} /> NUEVA PUBLICACIÓN</Button>
          </div>
        </div>

        <Card>
          <CardHeader
            title="Publicación destacada"
            subtitle="Solo puede haber una publicación destacada; se muestra en la cabecera de Clientes"
            action={<Star size={18} className="text-stadio-red" />}
          />
          <CardBody>
            {featured ? (
              <div className="flex flex-col gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10 sm:flex-row sm:items-center">
                <PromotionThumb promotion={featured} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-stadio-black dark:text-white">{featured.title}</p>
                  <p className="mt-0.5 text-xs text-stadio-gray">{promotionCategoryLabel(featured.category, categories)} · {periodLabel(featured)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" onClick={() => openEdit(featured)}>Editar</Button>
                  <Button variant="ghost" size="sm" onClick={() => toggleFeatured(featured)}>Quitar destacada</Button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-stadio-gray dark:text-white/50">
                No hay ninguna publicación destacada. Usa la estrella de una publicación para elegirla.
              </p>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="relative self-end">
                <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray" />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar por título..."
                  className="pl-9"
                  aria-label="Buscar publicaciones"
                />
              </div>
              <Field label="Categoría">
                <Select value={category} onChange={(event) => setCategory(event.target.value)}>
                  <option value="all">Todas</option>
                  {categories.map((item) => (
                    <option key={item.id} value={item.id}>{item.label}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Estado">
                <Select value={status} onChange={(event) => setStatus(event.target.value)}>
                  <option value="all">Todos</option>
                  {STATUSES.map((item) => <option key={item} value={item}>{ADMIN_STATUS_LABEL[item]}</option>)}
                </Select>
              </Field>
              <div className="self-end text-xs text-stadio-gray dark:text-white/50">
                {filtered.length} {filtered.length === 1 ? "publicación" : "publicaciones"}
              </div>
            </div>

            {filtered.length === 0 ? (
              <EmptyState title="Sin publicaciones" message="Crea una publicación o cambia los filtros seleccionados." />
            ) : (
              <div className="space-y-2">
                {filtered.map((promotion) => {
                  const adminStatus = promotionAdminStatus(promotion);
                  const visible = promotion.visible !== false;
                  return (
                    <div key={promotion.id} className="flex flex-col gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10 lg:flex-row lg:items-center">
                      <PromotionThumb promotion={promotion} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-sm font-bold text-stadio-black dark:text-white">{promotion.title}</p>
                          {promotion.featured && <Badge variant="error" dot>Destacada</Badge>}
                          <Badge variant={adminStatus === "active" ? "success" : adminStatus === "scheduled" ? "info" : adminStatus === "finished" ? "neutral" : adminStatus === "draft" ? "warning" : "neutral"} dot>
                            {ADMIN_STATUS_LABEL[adminStatus]}
                          </Badge>
                          {!visible && <Badge variant="neutral"><EyeOff size={11} /> Oculta</Badge>}
                        </div>
                        <p className="mt-0.5 text-xs text-stadio-gray">
                          {promotionCategoryLabel(promotion.category, categories)} · posición {promotion.position ?? 0}
                        </p>
                        <p className="mt-1 line-clamp-2 text-xs text-stadio-gray dark:text-white/50">{promotion.shortDescription}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        <Button variant="ghost" size="sm" onClick={() => movePromotion(promotion.id, -1)} aria-label="Subir publicación">
                          <ArrowUp size={15} />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => movePromotion(promotion.id, 1)} aria-label="Bajar publicación">
                          <ArrowDown size={15} />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => toggleFeatured(promotion)} aria-label={promotion.featured ? "Quitar destacada" : "Destacar publicación"}>
                          <Star size={15} className={promotion.featured ? "fill-stadio-red text-stadio-red" : ""} />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => toggleVisibility(promotion)} aria-label={visible ? "Ocultar publicación" : "Mostrar publicación"}>
                          {visible ? <Eye size={15} /> : <EyeOff size={15} />}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDetail(promotion)} aria-label="Ver ficha">
                          <Search size={15} />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openEdit(promotion)} aria-label="Editar publicación">
                          <Pencil size={15} />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(promotion)} aria-label="Eliminar publicación">
                          <Trash2 size={15} />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      <Modal open={draft !== null} onClose={closeEditor} title={draft?.id ? "Editar publicación" : "Nueva publicación"} size="xl">
        {draft && (
          <div className="space-y-5">
            {errors.length > 0 && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-stadio-red dark:border-red-900/50 dark:bg-red-950/30">
                {errors.map((error) => <p key={error}>{error}</p>)}
              </div>
            )}

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-stadio-gray">Información general</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Título">
                  <Input value={draft.title} onChange={(event) => updateDraft({ title: event.target.value })} />
                </Field>
                <Field label="Categoría">
                  <Select value={draft.category} onChange={(event) => updateDraft({ category: event.target.value })}>
                    {categories.map((item) => (
                      <option key={item.id} value={item.id}>{item.label}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Descripción corta">
                  <Input value={draft.shortDescription} onChange={(event) => updateDraft({ shortDescription: event.target.value })} />
                </Field>
                <ImageUrlInput
                  label="Imagen principal"
                  value={draft.image}
                  onChange={(image) => updateDraft({ image })}
                />
                <div className="sm:col-span-2">
                  <Field label="Descripción completa">
                    <Textarea rows={4} value={draft.description} onChange={(event) => updateDraft({ description: event.target.value })} />
                  </Field>
                </div>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-stadio-gray">Presentación</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Etiqueta informativa visible">
                  <Input
                    list="promotion-badge-options"
                    value={draft.badgeLabel ?? ""}
                    onChange={(event) => updateDraft({ badgeLabel: event.target.value })}
                    placeholder="Ej. Inscripciones abiertas"
                  />
                  <datalist id="promotion-badge-options">
                    {BADGE_OPTIONS.map((option) => <option key={option} value={option} />)}
                  </datalist>
                </Field>
                <Field label="Estado administrativo">
                  <Select value={draft.adminStatus ?? "draft"} onChange={(event) => updateDraft({ adminStatus: event.target.value as PromotionAdminStatus })}>
                    {STATUSES.map((item) => <option key={item} value={item}>{ADMIN_STATUS_LABEL[item]}</option>)}
                  </Select>
                </Field>
                <Field label="Texto del botón">
                  <Input
                    list="promotion-action-options"
                    value={draft.actionLabel}
                    onChange={(event) => updateDraft({ actionLabel: event.target.value })}
                  />
                  <datalist id="promotion-action-options">
                    {ACTION_OPTIONS.map((option) => <option key={option} value={option} />)}
                  </datalist>
                </Field>
                <Field label="Destino del botón">
                  <Input value={draft.href ?? ""} onChange={(event) => updateDraft({ href: event.target.value })} placeholder="/client/... o https://..." />
                </Field>
                <Field label="Posición en el listado">
                  <Input type="number" min={0} value={draft.position ?? 0} onChange={(event) => updateDraft({ position: Number(event.target.value) })} />
                </Field>
                <div className="flex flex-col justify-end gap-2 pb-1">
                  <label className="flex items-center gap-2 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
                    <input type="checkbox" checked={draft.external ?? false} onChange={(event) => updateDraft({ external: event.target.checked })} />
                    Enlace externo
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
                    <input type="checkbox" checked={draft.visible !== false} onChange={(event) => updateDraft({ visible: event.target.checked })} />
                    Visible para clientes
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
                    <input type="checkbox" checked={Boolean(draft.featured)} onChange={(event) => updateDraft({ featured: event.target.checked })} />
                    Destacar publicación
                  </label>
                </div>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-stadio-gray">Periodo</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Fecha de inicio">
                  <Input type="date" value={draft.startDate ?? ""} onChange={(event) => updateDraft({ startDate: event.target.value })} />
                </Field>
                <Field label="Fecha de fin">
                  <Input type="date" value={draft.endDate ?? ""} onChange={(event) => updateDraft({ endDate: event.target.value })} />
                </Field>
                <Field label="Texto de vigencia">
                  <Input value={draft.dateLabel ?? ""} onChange={(event) => updateDraft({ dateLabel: event.target.value })} placeholder="Ej. Promoción vigente" />
                </Field>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-stadio-gray">Información adicional</p>
              <div className="space-y-3">
                <Field label="Condiciones (una por línea)">
                  <Textarea
                    rows={3}
                    value={(draft.conditions ?? []).join("\n")}
                    onChange={(event) => updateDraft({ conditions: event.target.value.split("\n") })}
                  />
                </Field>
                <Field label="Información complementaria">
                  <Textarea rows={2} value={draft.complementaryInfo ?? ""} onChange={(event) => updateDraft({ complementaryInfo: event.target.value })} />
                </Field>
                <Field label="Fechas importantes">
                  <Textarea rows={2} value={draft.importantDates ?? ""} onChange={(event) => updateDraft({ importantDates: event.target.value })} />
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Contacto">
                    <Input value={draft.contact ?? ""} onChange={(event) => updateDraft({ contact: event.target.value })} />
                  </Field>
                  <Field label="Información de inscripción">
                    <Input value={draft.registration ?? ""} onChange={(event) => updateDraft({ registration: event.target.value })} />
                  </Field>
                  <Field label="Público destinatario">
                    <Input value={draft.audience ?? ""} onChange={(event) => updateDraft({ audience: event.target.value })} />
                  </Field>
                  <Field label="Precio">
                    <Input value={draft.price ?? ""} onChange={(event) => updateDraft({ price: event.target.value })} />
                  </Field>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={closeEditor}>Cancelar</Button>
              <Button onClick={save}>GUARDAR PUBLICACIÓN</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={detail !== null} onClose={() => setDetail(null)} title={detail?.title ?? "Publicación"} size="lg">
        {detail && (
          <div className="space-y-4">
            {detail.image && (
              <img src={detail.image} alt="" className="h-48 w-full rounded-xl object-cover" />
            )}
            <div className="flex flex-wrap gap-2">
              <Badge variant="neutral">{promotionCategoryLabel(detail.category, categories)}</Badge>
              <Badge variant="neutral">{ADMIN_STATUS_LABEL[promotionAdminStatus(detail)]}</Badge>
              {detail.badgeLabel && <Badge variant="info">{detail.badgeLabel}</Badge>}
            </div>
            <p className="text-sm text-stadio-gray-dark dark:text-white/70">{detail.shortDescription}</p>
            <p className="text-sm text-stadio-gray-dark dark:text-white/70">{detail.description}</p>
            <div className="grid gap-2 text-xs text-stadio-gray dark:text-white/60 sm:grid-cols-2">
              <p><span className="font-bold">Vigencia:</span> {periodLabel(detail)}</p>
              {detail.actionLabel && <p><span className="font-bold">Botón:</span> {detail.actionLabel} · {detail.external ? "externo" : "interno"}</p>}
              {detail.audience && <p><span className="font-bold">Público:</span> {detail.audience}</p>}
              {detail.price && <p><span className="font-bold">Precio:</span> {detail.price}</p>}
            </div>
            {detail.conditions && detail.conditions.length > 0 && (
              <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-wide text-stadio-gray">Condiciones</p>
                <ul className="space-y-1">
                  {detail.conditions.map((condition) => <li key={condition} className="text-xs text-stadio-gray-dark dark:text-white/60">• {condition}</li>)}
                </ul>
              </div>
            )}
            {detail.complementaryInfo && <p className="text-xs text-stadio-gray-dark dark:text-white/60">{detail.complementaryInfo}</p>}
            {detail.importantDates && <p className="text-xs text-stadio-gray-dark dark:text-white/60"><span className="font-bold">Fechas importantes:</span> {detail.importantDates}</p>}
            {(detail.contact || detail.registration) && (
              <p className="text-xs text-stadio-gray-dark dark:text-white/60">
                <span className="font-bold">Contacto e inscripción:</span> {[detail.contact, detail.registration].filter(Boolean).join(" · ")}
              </p>
            )}
            {detail.href && (
              <Button
                variant="secondary"
                className="w-full"
                onClick={() => {
                  if (detail.external) window.open(detail.href, "_blank", "noopener,noreferrer");
                  else navigate(detail.href!);
                }}
              >
                {detail.actionLabel}
              </Button>
            )}
          </div>
        )}
      </Modal>

      <Modal open={categoryOpen} onClose={closeCategoryManager} title="Categorías">
        <div className="space-y-4">
          <p className="text-sm text-stadio-gray dark:text-white/60">
            Las cuatro categorías originales se mantienen. Puedes añadir, renombrar o eliminar
            categorías que no tengan publicaciones asociadas.
          </p>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={categoryName}
              onChange={(event) => { setCategoryName(event.target.value); setCategoryError(""); }}
              placeholder="Nueva categoría"
              aria-label="Nombre de la nueva categoría"
            />
            <Button onClick={createCategory}>CREAR</Button>
          </div>

          {categoryError && <p className="rounded-lg bg-red-50 p-2 text-xs font-semibold text-stadio-red dark:bg-red-950/30">{categoryError}</p>}

          <div className="space-y-2">
            {categories.map((item) => {
              const usage = promotions.filter((promotion) => promotion.category === item.id).length;
              const editing = editingCategoryId === item.id;
              return (
                <div key={item.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-100 p-2.5 dark:border-white/10">
                  {editing ? (
                    <>
                      <Input
                        value={editingCategoryName}
                        onChange={(event) => setEditingCategoryName(event.target.value)}
                        aria-label={`Nuevo nombre para ${item.label}`}
                        className="min-w-[160px] flex-1"
                      />
                      <Button variant="secondary" size="sm" onClick={saveCategoryEdit} aria-label="Guardar categoría">
                        <Check size={14} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => { setEditingCategoryId(null); setCategoryError(""); }}
                        aria-label="Cancelar edición"
                      >
                        <X size={14} />
                      </Button>
                    </>
                  ) : (
                    <>
                      <span className="min-w-[140px] flex-1 text-sm font-semibold text-stadio-black dark:text-white">{item.label}</span>
                      <Badge variant="neutral">{usage} publicaciones</Badge>
                      <Button variant="ghost" size="sm" onClick={() => startEditCategory(item)} aria-label={`Editar ${item.label}`}>
                        <Pencil size={14} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => requestDeleteCategory(item)}
                        aria-label={`Eliminar ${item.label}`}
                        title={usage > 0 ? "No se puede eliminar una categoría con publicaciones" : "Eliminar categoría"}
                      >
                        <Trash2 size={14} />
                      </Button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Modal>

      <Confirmation
        open={deleteCategoryTarget !== null}
        title="Eliminar categoría"
        message={`¿Seguro que quieres eliminar "${deleteCategoryTarget?.label ?? ""}"? Solo es posible si no tiene publicaciones asociadas.`}
        confirmLabel="Eliminar"
        danger
        onConfirm={confirmDeleteCategory}
        onCancel={() => setDeleteCategoryTarget(null)}
      />

      <Confirmation
        open={deleteTarget !== null}
        title="Eliminar publicación"
        message={`¿Seguro que quieres eliminar "${deleteTarget?.title ?? ""}"? Dejará de aparecer en la sección de Clientes.`}
        confirmLabel="Eliminar"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}

function PromotionThumb({ promotion }: { promotion: Promotion }) {
  const Icon = promotion.icon ?? CATEGORY_ICON[promotion.category] ?? CATEGORY_ICON.offer;
  if (imageFor(promotion)) {
    return <img src={imageFor(promotion)} alt="" className="h-14 w-20 shrink-0 rounded-lg object-cover" />;
  }
  return (
    <div className={`grid h-14 w-20 shrink-0 place-items-center rounded-lg bg-gradient-to-br ${promotion.visual}`}>
      <Icon size={22} className="text-white/80" />
    </div>
  );
}
