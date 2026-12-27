import { useMemo, useState } from "react";
import { Pencil, Search, Power, BookOpen } from "lucide-react";
import { Card, CardBody, CardHeader } from "../Card";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { EmptyState } from "../EmptyState";
import { Field, Input, Select } from "../Input";
import type { ClassSession, ClassType } from "../../types";

interface ClassTypesPanelProps {
  types: ClassType[];
  sessions: ClassSession[];
  onEdit: (type: ClassType) => void;
  onToggle: (type: ClassType) => void;
}

export function ClassTypesPanel({ types, sessions, onEdit, onToggle }: ClassTypesPanelProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");

  const categories = useMemo(
    () => [...new Set(types.map((type) => type.category).filter(Boolean) as string[])].sort(),
    [types]
  );

  const filtered = types.filter((type) => {
    if (query.trim() && !type.name.toLowerCase().includes(query.trim().toLowerCase())) return false;
    if (category !== "all" && type.category !== category) return false;
    if (status === "active" && !type.active) return false;
    if (status === "inactive" && type.active) return false;
    return true;
  });

  const clearFilters = () => {
    setQuery("");
    setCategory("all");
    setStatus("all");
  };

  return (
    <Card>
      <CardHeader
        title="Tipos de clase"
        subtitle={`${types.length} ${types.length === 1 ? "tipo configurado" : "tipos configurados"}`}
        action={<BookOpen size={18} className="text-stadio-gray" />}
      />
      <CardBody className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative self-end lg:col-span-2">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar tipo de clase..."
              aria-label="Buscar tipos de clase"
              className="pl-9"
            />
          </div>
          <Field label="Categoría">
            <Select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filtrar por categoría">
              <option value="all">Todas las categorías</option>
              {categories.map((item) => <option key={item} value={item}>{item}</option>)}
            </Select>
          </Field>
          <Field label="Estado">
            <Select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filtrar por estado">
              <option value="all">Todos los estados</option>
              <option value="active">Activos</option>
              <option value="inactive">Inactivos</option>
            </Select>
          </Field>
        </div>
        <div className="flex justify-end">
          <Button variant="ghost" size="sm" onClick={clearFilters}>Limpiar filtros</Button>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No hay tipos de clase"
            message="Crea un tipo de clase o cambia los filtros seleccionados."
          />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {filtered.map((type) => {
              const futureSessions = sessions.filter(
                (session) =>
                  session.classTypeId === type.id &&
                  session.date >= new Date().toISOString().slice(0, 10)
              ).length;
              return (
                <div key={type.id} className="rounded-2xl border border-gray-100 p-4 dark:border-white/10">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-stadio-black dark:text-white">{type.name}</p>
                      <p className="mt-1 line-clamp-2 text-xs text-stadio-gray dark:text-white/50">
                        {type.description}
                      </p>
                    </div>
                    <Badge variant={type.active ? "success" : "neutral"} dot>
                      {type.active ? "Activo" : "Inactivo"}
                    </Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {type.category && <Badge variant="neutral">{type.category}</Badge>}
                    {type.level && <Badge variant="neutral">{type.level}</Badge>}
                    <Badge variant="info">{type.defaultDuration ?? "—"}</Badge>
                    <Badge variant="info">Capacidad {type.defaultCapacity ?? "—"}</Badge>
                    {futureSessions > 0 && <Badge variant="warning">{futureSessions} sesiones próximas</Badge>}
                  </div>
                  {type.materials && type.materials.length > 0 && (
                    <p className="mt-2 text-[11px] text-stadio-gray dark:text-white/40">
                      Material: {type.materials.join(" · ")}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" onClick={() => onEdit(type)}>
                      <Pencil size={14} /> Editar
                    </Button>
                    <Button
                      variant={type.active ? "danger" : "secondary"}
                      size="sm"
                      onClick={() => onToggle(type)}
                    >
                      <Power size={14} /> {type.active ? "Desactivar" : "Activar"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardBody>
    </Card>
  );
}
