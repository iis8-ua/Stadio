import { useMemo, useState } from "react";
import { Pencil, Plus, Search, Tags } from "lucide-react";
import { Card, CardBody, CardHeader } from "../../Card";
import { Badge } from "../../Badge";
import { Button } from "../../Button";
import { EmptyState } from "../../EmptyState";
import { Field, Input, Select, Textarea } from "../../Input";
import { Modal } from "../../Modal";
import { appendAudit } from "../../../features/settings/auditLog";
import {
  createFacilitySpace,
  updateFacilitySpace,
  useFacilitySpaces,
} from "../../../features/facilities/spacesStore";
import { useFacilityCategories } from "../../../features/facilities/facilityCategories";
import { FacilityCategoriesModal } from "./FacilityCategoriesModal";
import type { FacilitySpace } from "../../../types";

const STATUSES: FacilitySpace["status"][] = [
  "Disponible",
  "Mantenimiento",
  "Fuera de servicio",
  "No disponible",
];

function emptySpace(defaultCategory = "Sala deportiva"): FacilitySpace {
  return {
    id: "",
    name: "",
    category: defaultCategory,
    capacity: 20,
    status: "Disponible",
    covered: false,
    features: [],
    description: "",
  };
}

export function FacilitiesSpacesPanel() {
  const spaces = useFacilitySpaces();
  const categories = useFacilityCategories("space");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [draft, setDraft] = useState<FacilitySpace | null>(null);
  const [categoryOpen, setCategoryOpen] = useState(false);

  const categoryOptions = [
    ...new Set([...categories, ...spaces.map((space) => space.category).filter(Boolean)]),
  ];

  const filtered = spaces.filter((space) => {
    if (query.trim() && !space.name.toLowerCase().includes(query.trim().toLowerCase())) return false;
    if (category !== "all" && space.category !== category) return false;
    if (status !== "all" && space.status !== status) return false;
    return true;
  });

  const grouped = useMemo(() => {
    const map = new Map<string, FacilitySpace[]>();
    for (const space of filtered) {
      const list = map.get(space.category) ?? [];
      list.push(space);
      map.set(space.category, list);
    }
    return [...map.entries()];
  }, [filtered]);

  const save = () => {
    if (!draft || !draft.name.trim()) return;
    const next: FacilitySpace = {
      ...draft,
      name: draft.name.trim(),
      features: (draft.features ?? [])
        .map((feature) => feature.trim())
        .filter(Boolean),
    };
    if (next.id) {
      updateFacilitySpace(next);
    } else {
      createFacilitySpace({ ...next, id: `space-${Date.now()}` });
    }
    appendAudit(
      "Instalaciones",
      `${draft.id ? "Actualización" : "Alta"} de espacio: ${next.name}.`,
      next.name
    );
    setDraft(null);
  };

  return (
    <>
      <Card>
        <CardHeader
          title="Espacios"
          subtitle={`${spaces.length} recursos configurados`}
          action={
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => setCategoryOpen(true)}>
                <Tags size={14} /> CATEGORÍAS
              </Button>
              <Button size="sm" onClick={() => setDraft(emptySpace(categories[0]))}>
                <Plus size={14} /> Nuevo espacio
              </Button>
            </div>
          }
        />
        <CardBody className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative self-end lg:col-span-2">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray" />
              <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar espacio..." className="pl-9" aria-label="Buscar espacios" />
            </div>
            <Field label="Categoría">
              <Select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filtrar espacios por categoría">
                <option value="all">Todas las categorías</option>
                {categoryOptions.map((item) => <option key={item} value={item}>{item}</option>)}
              </Select>
            </Field>
            <Field label="Estado">
              <Select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filtrar espacios por estado">
                <option value="all">Todos los estados</option>
                {STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
              </Select>
            </Field>
          </div>

          {filtered.length === 0 ? (
            <EmptyState title="No hay espacios" message="Crea un espacio o cambia los filtros seleccionados." />
          ) : (
            <div className="space-y-5">
              {grouped.map(([categoryName, categorySpaces]) => (
                <div key={categoryName} className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-stadio-gray">{categoryName}</p>
                  <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                    {categorySpaces.map((space) => (
                      <div key={space.id} className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-stadio-black dark:text-white">{space.name}</p>
                          </div>
                          <Badge variant={space.status === "Disponible" ? "success" : space.status === "Mantenimiento" ? "warning" : "error"} dot>
                            {space.status}
                          </Badge>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {space.capacity !== undefined && <Badge variant="neutral">{space.capacity} plazas</Badge>}
                          {space.category.startsWith("Pista") && <Badge variant="neutral">{space.covered ? "Cubierta" : "Descubierta"}</Badge>}
                          {(space.features ?? []).filter(Boolean).map((feature) => <Badge key={feature} variant="info">{feature}</Badge>)}
                        </div>
                        <div className="mt-3 flex justify-end">
                          <Button variant="secondary" size="sm" onClick={() => setDraft(space)}><Pencil size={14} /> Editar</Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <Modal open={draft !== null} onClose={() => setDraft(null)} title={draft?.id ? "Editar espacio" : "Nuevo espacio"}>
        {draft && (
          <div className="space-y-3">
            <Field label="Nombre"><Input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Categoría">
                <Select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })}>
                  {categoryOptions.map((item) => <option key={item} value={item}>{item}</option>)}
                </Select>
              </Field>
              <Field label="Estado">
                <Select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as FacilitySpace["status"] })}>
                  {STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
                </Select>
              </Field>
              <Field label="Capacidad"><Input type="number" min={0} value={draft.capacity ?? ""} onChange={(event) => setDraft({ ...draft, capacity: event.target.value ? Number(event.target.value) : undefined })} /></Field>
            </div>
            <Field label="Características (una por línea)">
              <Textarea
                rows={3}
                value={(draft.features ?? []).join("\n")}
                placeholder={"Ej. Aforo reducido\nIluminación regulable"}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    features: event.target.value.split(/\r?\n/),
                  })
                }
              />
            </Field>
            <Field label="Descripción"><Textarea rows={2} value={draft.description ?? ""} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></Field>
            <label className="flex items-center gap-2 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
              <input type="checkbox" checked={draft.covered ?? false} onChange={(event) => setDraft({ ...draft, covered: event.target.checked })} />
              Instalación cubierta
            </label>
            <Button className="w-full" onClick={save}>GUARDAR ESPACIO</Button>
          </div>
        )}
      </Modal>

      {categoryOpen && (
        <FacilityCategoriesModal
          kind="space"
          onClose={() => setCategoryOpen(false)}
          onCategoryDeleted={(label) => {
            if (category === label) setCategory("all");
          }}
        />
      )}
    </>
  );
}
