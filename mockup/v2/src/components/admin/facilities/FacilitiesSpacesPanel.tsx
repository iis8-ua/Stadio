import { useMemo, useState } from "react";
import { Pencil, Plus, Search } from "lucide-react";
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
import type { FacilitySpace, FacilitySpaceCategory } from "../../../types";

const CATEGORIES: FacilitySpaceCategory[] = [
  "Sala deportiva",
  "Pista de pádel",
  "Pista de tenis",
  "Piscina",
  "Vestuario",
  "Zona común",
  "Sauna",
  "Parque infantil",
  "Otro",
];

const STATUSES: FacilitySpace["status"][] = [
  "Disponible",
  "Mantenimiento",
  "Fuera de servicio",
  "No disponible",
];

function emptySpace(): FacilitySpace {
  return {
    id: "",
    name: "",
    category: "Sala deportiva",
    capacity: 20,
    location: "",
    status: "Disponible",
    covered: false,
    features: [],
    description: "",
  };
}

export function FacilitiesSpacesPanel() {
  const spaces = useFacilitySpaces();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [draft, setDraft] = useState<FacilitySpace | null>(null);

  const filtered = spaces.filter((space) => {
    if (query.trim() && !space.name.toLowerCase().includes(query.trim().toLowerCase())) return false;
    if (category !== "all" && space.category !== category) return false;
    if (status !== "all" && space.status !== status) return false;
    return true;
  });

  const grouped = useMemo(() => {
    const map = new Map<FacilitySpaceCategory, FacilitySpace[]>();
    for (const space of filtered) {
      const list = map.get(space.category) ?? [];
      list.push(space);
      map.set(space.category, list);
    }
    return [...map.entries()];
  }, [filtered]);

  const save = () => {
    if (!draft || !draft.name.trim()) return;
    if (draft.id) {
      updateFacilitySpace(draft);
    } else {
      createFacilitySpace({ ...draft, id: `space-${Date.now()}` });
    }
    appendAudit("Instalaciones", `${draft.id ? "Actualización" : "Alta"} de espacio: ${draft.name}.`, draft.name);
    setDraft(null);
  };

  return (
    <>
      <Card>
        <CardHeader
          title="Espacios"
          subtitle={`${spaces.length} recursos configurados`}
          action={<Button size="sm" onClick={() => setDraft(emptySpace())}><Plus size={14} /> Nuevo espacio</Button>}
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
                {CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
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
                            <p className="text-xs text-stadio-gray">{space.location || "Sin ubicación"}</p>
                          </div>
                          <Badge variant={space.status === "Disponible" ? "success" : space.status === "Mantenimiento" ? "warning" : "error"} dot>
                            {space.status}
                          </Badge>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {space.capacity !== undefined && <Badge variant="neutral">{space.capacity} plazas</Badge>}
                          {space.category.startsWith("Pista") && <Badge variant="neutral">{space.covered ? "Cubierta" : "Descubierta"}</Badge>}
                          {(space.features ?? []).map((feature) => <Badge key={feature} variant="info">{feature}</Badge>)}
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
                <Select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value as FacilitySpaceCategory })}>
                  {CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
                </Select>
              </Field>
              <Field label="Estado">
                <Select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as FacilitySpace["status"] })}>
                  {STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
                </Select>
              </Field>
              <Field label="Capacidad"><Input type="number" min={0} value={draft.capacity ?? ""} onChange={(event) => setDraft({ ...draft, capacity: event.target.value ? Number(event.target.value) : undefined })} /></Field>
              <Field label="Ubicación"><Input value={draft.location ?? ""} onChange={(event) => setDraft({ ...draft, location: event.target.value })} /></Field>
            </div>
            <Field label="Características (separadas por comas)">
              <Input value={(draft.features ?? []).join(", ")} onChange={(event) => setDraft({ ...draft, features: event.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} />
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
    </>
  );
}
