import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Search,
  Users,
} from "lucide-react";
import { Card, CardBody } from "../../components/Card";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Input, Select } from "../../components/Input";
import { Modal } from "../../components/Modal";
import { EmptyState } from "../../components/EmptyState";
import { useToast } from "../../hooks/useToast";
import {
  filterPromotions,
  isPromotionPublished,
  periodLabel,
  promotionStatus,
  promotionStatusLabel,
  type Promotion,
  type PromotionFilter,
  type PromotionSort,
} from "../../features/promotions/promotions";
import { usePromotions } from "../../features/promotions/promotionsStore";
import {
  promotionCategoryLabel,
  usePromotionCategories,
} from "../../features/promotions/promotionCategories";

function PromoVisual({ promotion, tall = false }: { promotion: Promotion; tall?: boolean }) {
  const Icon = promotion.icon;
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br ${promotion.visual} ${
        tall ? "h-40 sm:h-48" : "h-32"
      }`}
      aria-hidden
    >
      {promotion.image ? (
        <>
          <img
            src={promotion.image}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
        </>
      ) : (
        <Icon size={tall ? 64 : 48} className="text-white/85" strokeWidth={1.4} />
      )}
    </div>
  );
}

export function ClientPromotions() {
  const { notify } = useToast();
  const promotions = usePromotions();
  const categories = usePromotionCategories();
  const categoryFilters = [{ id: "all", label: "Todas" }, ...categories];
  const published = useMemo(
    () => promotions.filter((promotion) => isPromotionPublished(promotion)),
    [promotions]
  );
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<PromotionFilter>("all");
  const [sort, setSort] = useState<PromotionSort>("position");
  const [selected, setSelected] = useState<Promotion | null>(null);

  const featured = published.find(
    (p) =>
      p.featured &&
      promotionStatus(p) !== "ended" &&
      (filter === "all" || p.category === filter)
  );
  const visible = useMemo(
    () =>
      filterPromotions(
        published.filter((promotion) => promotion.id !== featured?.id),
        { query, filter, sort }
      ),
    [published, query, filter, sort, featured?.id]
  );

  const navigate = useNavigate();

  const openAction = (promotion: Promotion) => {
    if (promotion.href) {
      if (promotion.external) {
        window.open(promotion.href, "_blank", "noopener,noreferrer");
      } else {
        navigate(promotion.href);
      }
      return;
    }
    notify(`"${promotion.title}": consulta la información en recepción.`, "info");
  };

  const selectedStatus = selected ? promotionStatus(selected) : null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">Promociones</h1>
        <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
          Descubre las actividades, cursos y oportunidades de STADIO
        </p>
      </div>

      {/* Buscador */}
      <Card>
        <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1">
            <span className="mb-1.5 block text-xs font-semibold text-stadio-gray-dark dark:text-white/60">Buscar</span>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por título o descripción..."
                aria-label="Buscar promociones"
                className="pl-9"
              />
            </div>
          </label>
          <label className="sm:w-56">
            <span className="mb-1.5 block text-xs font-semibold text-stadio-gray-dark dark:text-white/60">Ordenar por</span>
            <Select value={sort} onChange={(e) => setSort(e.target.value as PromotionSort)} aria-label="Ordenar promociones">
              <option value="position" disabled hidden>
                Ordenar por
              </option>
              <option value="recent">Más recientes</option>
              <option value="ending">Próximas a finalizar</option>
            </Select>
          </label>
        </CardBody>
      </Card>

      {/* Destacada */}
      {featured && (
        <Card className="overflow-hidden">
          <div className="grid sm:grid-cols-2">
            <PromoVisual promotion={featured} tall />
            <CardBody className="flex flex-col justify-center gap-3">
              <div className="flex flex-wrap gap-2">
                <Badge variant="error" dot>Destacado</Badge>
                {featured.badgeLabel && <Badge variant="info">{featured.badgeLabel}</Badge>}
              </div>
              <h2 className="text-xl font-extrabold text-stadio-black dark:text-white">{featured.title}</h2>
              <p className="text-sm text-stadio-gray-dark dark:text-white/60">{featured.shortDescription}</p>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-stadio-gray dark:text-white/50">
                <CalendarDays size={13} /> {periodLabel(featured)}
              </p>
              <Button className="w-full sm:w-auto" onClick={() => setSelected(featured)}>
                {featured.actionLabel || "Ver promoción"} <ArrowRight size={16} />
              </Button>
            </CardBody>
          </div>
        </Card>
      )}

      {/* Filtros */}
      <div className="flex flex-wrap gap-1.5">
        {categoryFilters.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            aria-pressed={filter === f.id}
            className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
              filter === f.id
                ? "bg-stadio-red text-white"
                : "bg-stadio-gray-light text-stadio-gray-dark hover:bg-gray-200 dark:bg-white/10 dark:text-white/60 dark:hover:bg-white/15"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Listado */}
      {published.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState title="Sin promociones publicadas" message="Vuelve pronto para descubrir las novedades de STADIO." />
          </CardBody>
        </Card>
      ) : visible.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              title="Sin resultados"
              message="No hay promociones que coincidan con la búsqueda o los filtros."
            />
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((p) => {
            const status = promotionStatus(p);
            const badge = promotionStatusLabel(status);
            const ended = status === "ended";
            return (
              <Card key={p.id} className={`overflow-hidden ${ended ? "opacity-70" : ""}`}>
                <PromoVisual promotion={p} />
                <CardBody className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-stadio-red">
                      {promotionCategoryLabel(p.category, categories)}
                    </span>
                    <div className="flex flex-wrap justify-end gap-1">
                      {p.badgeLabel && <Badge variant="info">{p.badgeLabel}</Badge>}
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelected(p)}
                    className="block text-left text-base font-bold text-stadio-black hover:text-stadio-red dark:text-white dark:hover:text-red-300"
                  >
                    {p.title}
                  </button>
                  <p className="line-clamp-2 text-xs text-stadio-gray dark:text-white/50">{p.shortDescription}</p>
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-stadio-gray dark:text-white/40">
                    <CalendarDays size={12} /> {periodLabel(p)}
                  </p>
                  <Button variant="secondary" size="sm" className="w-full" onClick={() => setSelected(p)}>
                    Ver detalles
                  </Button>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      {/* Detalle */}
      <Modal open={selected !== null} onClose={() => setSelected(null)} title={selected?.title ?? ""}>
        {selected && (
          <div className="space-y-4">
            <PromoVisual promotion={selected} tall />

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral">{promotionCategoryLabel(selected.category, categories)}</Badge>
              {selected.badgeLabel && <Badge variant="info">{selected.badgeLabel}</Badge>}
              {selectedStatus && <Badge variant={promotionStatusLabel(selectedStatus).variant}>{promotionStatusLabel(selectedStatus).label}</Badge>}
            </div>

            <p className="text-sm text-stadio-gray-dark dark:text-white/70">{selected.description}</p>

            {selected.complementaryInfo && (
              <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                <p className="text-xs font-bold uppercase tracking-wide text-stadio-gray">Información complementaria</p>
                <p className="mt-1 whitespace-pre-line text-xs text-stadio-gray-dark dark:text-white/60">{selected.complementaryInfo}</p>
              </div>
            )}
            {selected.importantDates && (
              <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                <p className="text-xs font-bold uppercase tracking-wide text-stadio-gray">Fechas importantes</p>
                <p className="mt-1 whitespace-pre-line text-xs text-stadio-gray-dark dark:text-white/60">{selected.importantDates}</p>
              </div>
            )}
            {(selected.contact || selected.registration) && (
              <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                <p className="text-xs font-bold uppercase tracking-wide text-stadio-gray">Contacto e inscripción</p>
                {selected.contact && <p className="mt-1 text-xs text-stadio-gray-dark dark:text-white/60">{selected.contact}</p>}
                {selected.registration && <p className="mt-1 whitespace-pre-line text-xs text-stadio-gray-dark dark:text-white/60">{selected.registration}</p>}
              </div>
            )}

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                <p className="text-xs text-stadio-gray">Vigencia</p>
                <p className="text-sm font-bold text-stadio-black dark:text-white">{periodLabel(selected)}</p>
              </div>
              {selected.audience && (
                <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                  <p className="text-xs text-stadio-gray">Público destinatario</p>
                  <p className="text-sm font-bold text-stadio-black dark:text-white">{selected.audience}</p>
                </div>
              )}
              {selected.price && (
                <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                  <p className="text-xs text-stadio-gray">Precio</p>
                  <p className="text-sm font-bold text-stadio-black dark:text-white">{selected.price}</p>
                </div>
              )}
              {selected.discount && (
                <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                  <p className="text-xs text-stadio-gray">Descuento</p>
                  <p className="text-sm font-bold text-stadio-black dark:text-white">{selected.discount}</p>
                </div>
              )}
              {selected.seats != null && (
                <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                  <p className="text-xs text-stadio-gray">Plazas</p>
                  <p className="inline-flex items-center gap-1.5 text-sm font-bold text-stadio-black dark:text-white">
                    <Users size={14} /> {selected.seats}
                  </p>
                </div>
              )}
            </div>

            {selected.conditions && selected.conditions.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-stadio-gray">Condiciones</p>
                <ul className="space-y-1">
                  {selected.conditions.map((c) => (
                    <li key={c} className="flex gap-2 text-xs text-stadio-gray-dark dark:text-white/60">
                      <span className="text-stadio-red">•</span> {c}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <Button className="w-full" onClick={() => openAction(selected)} disabled={selectedStatus === "ended"}>
              {selectedStatus === "ended" ? "Promoción finalizada" : selected.actionLabel}
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
