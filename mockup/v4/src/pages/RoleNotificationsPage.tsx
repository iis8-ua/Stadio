import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Archive,
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  Info,
  Megaphone,
  RotateCcw,
  Search,
  Trash2,
  XCircle,
} from "lucide-react";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { Card, CardBody } from "../components/Card";
import { Confirmation } from "../components/Confirmation";
import { EmptyState } from "../components/EmptyState";
import { Input, Select } from "../components/Input";
import { Modal } from "../components/Modal";
import { Pagination } from "../components/Pagination";
import { StatCard } from "../components/StatCard";
import { useAuth } from "../features/auth/authContext";
import {
  NOTIFICATION_TYPE_LABELS,
  formatNotificationTime,
  type NotificationCenterType,
} from "../features/notifications/notificationCenter";
import {
  ROLE_INBOX_CATEGORIES,
  ROLE_INBOX_CATEGORY_LABELS,
  archiveRoleInboxItem,
  markAllRoleInboxRead,
  markRoleInboxItemRead,
  markRoleInboxItemUnread,
  removeRoleInboxItem,
  restoreRoleInboxItem,
  useRoleInbox,
  type RoleInboxCategory,
  type RoleInboxItem,
} from "../features/notifications/roleInbox";
import { DEMO_TRAINER_EMPLOYEE_ID } from "../features/trainer/trainerProfiles";
import { useToast } from "../hooks/useToast";
import type { Role } from "../types";

const PAGE_SIZE = 6;

type StatusFilter = "all" | "unread" | "read" | "archived";
type PeriodFilter = "all" | "today" | "week" | "month";

const TYPE_META: Record<
  NotificationCenterType,
  {
    label: string;
    variant: "info" | "warning" | "success" | "error";
    icon: typeof Info;
    iconClass: string;
  }
> = {
  info: {
    label: NOTIFICATION_TYPE_LABELS.info,
    variant: "info",
    icon: Info,
    iconClass: "bg-stadio-blue-bg text-stadio-blue dark:bg-blue-950/50 dark:text-blue-300",
  },
  warning: {
    label: NOTIFICATION_TYPE_LABELS.warning,
    variant: "warning",
    icon: AlertTriangle,
    iconClass:
      "bg-stadio-amber-bg text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
  },
  success: {
    label: NOTIFICATION_TYPE_LABELS.success,
    variant: "success",
    icon: CheckCircle2,
    iconClass:
      "bg-stadio-green-bg text-stadio-green dark:bg-green-950/50 dark:text-green-300",
  },
  error: {
    label: NOTIFICATION_TYPE_LABELS.error,
    variant: "error",
    icon: XCircle,
    iconClass: "bg-red-100 text-stadio-red dark:bg-red-950/50 dark:text-red-300",
  },
};

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "unread", label: "Sin leer" },
  { value: "read", label: "Leídas" },
  { value: "archived", label: "Archivadas" },
];

const PERIOD_OPTIONS: { value: PeriodFilter; label: string }[] = [
  { value: "all", label: "Cualquier fecha" },
  { value: "today", label: "Hoy" },
  { value: "week", label: "Últimos 7 días" },
  { value: "month", label: "Últimos 30 días" },
];

function inPeriod(createdAt: string, period: PeriodFilter, now: Date): boolean {
  if (period === "all") return true;
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return false;
  if (period === "today") return date.toDateString() === now.toDateString();
  const diff = now.getTime() - date.getTime();
  if (diff < 0) return false;
  if (period === "week") return diff <= 7 * 86_400_000;
  return diff <= 30 * 86_400_000;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const ROLE_COPY: Record<
  Exclude<Role, "admin" | "reception">,
  { subtitle: string; emptyTitle: string; emptyMessage: string; announcementsHint: string }
> = {
  client: {
    subtitle: "Consulta tus avisos personales, reubicaciones y comunicados del centro.",
    emptyTitle: "No tienes notificaciones",
    emptyMessage: "Cuando el centro o tus actividades generen avisos aparecerán aquí.",
    announcementsHint: "Comunicados enviados por el centro",
  },
  trainer: {
    subtitle: "Consulta tus avisos de sesiones, cambios y comunicados del centro.",
    emptyTitle: "No tienes notificaciones",
    emptyMessage: "Cuando haya solicitudes, cambios o comunicados aparecerán aquí.",
    announcementsHint: "Comunicados de administración",
  },
  maintenance: {
    subtitle: "Consulta las incidencias asignadas y los comunicados del centro.",
    emptyTitle: "No tienes notificaciones",
    emptyMessage: "Cuando se te asignen incidencias o haya comunicados aparecerán aquí.",
    announcementsHint: "Comunicados de administración",
  },
};

export function RoleNotificationsPage() {
  const { notify } = useToast();
  const {
    role,
    clientId,
    trainerEmployeeId,
    trainerProfile,
    maintenanceEmployeeId,
  } = useAuth();

  const viewerId =
    role === "client"
      ? clientId ?? "c1"
      : role === "trainer"
        ? trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID
        : role === "maintenance"
          ? maintenanceEmployeeId ?? "emp13"
          : null;

  const items = useRoleInbox(role, viewerId, trainerProfile);
  const [now] = useState(() => new Date());

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | NotificationCenterType>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | RoleInboxCategory>("all");
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>("all");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RoleInboxItem | null>(null);

  const inboxRole = role === "client" || role === "trainer" || role === "maintenance" ? role : null;
  const copy = inboxRole ? ROLE_COPY[inboxRole] : ROLE_COPY.client;

  const activeItems = items.filter((item) => !item.archived);
  const unreadCount = activeItems.filter((item) => !item.read).length;
  const archivedCount = items.filter((item) => item.archived).length;
  const announcementCount = activeItems.filter(
    (item) => item.category === "announcements"
  ).length;
  const availableCategories = ROLE_INBOX_CATEGORIES.filter((category) =>
    items.some((item) => item.category === category)
  );

  const filtered = useMemo(() => {
    const needle = normalizeText(query.trim());
    return items.filter((item) => {
      if (statusFilter === "archived") {
        if (!item.archived) return false;
      } else if (item.archived) {
        return false;
      }
      if (statusFilter === "unread" && item.read) return false;
      if (statusFilter === "read" && !item.read) return false;
      if (typeFilter !== "all" && item.type !== typeFilter) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (!inPeriod(item.createdAt, periodFilter, now)) return false;
      if (needle) {
        const haystack = normalizeText(
          `${item.title} ${item.description} ${item.detail} ${item.typeLabel ?? ""}`
        );
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }, [items, query, typeFilter, statusFilter, categoryFilter, periodFilter, now]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const hasFilters =
    query.trim() !== "" ||
    typeFilter !== "all" ||
    statusFilter !== "all" ||
    categoryFilter !== "all" ||
    periodFilter !== "all";

  const selected = selectedId
    ? items.find((item) => item.id === selectedId) ?? null
    : null;

  const canManage = Boolean(inboxRole && viewerId);

  const resetFilters = () => {
    setQuery("");
    setTypeFilter("all");
    setStatusFilter("all");
    setCategoryFilter("all");
    setPeriodFilter("all");
    setPage(1);
  };

  const openDetail = (item: RoleInboxItem) => {
    setSelectedId(item.id);
    if (!item.read && inboxRole && viewerId) {
      markRoleInboxItemRead(item.id, inboxRole, viewerId);
    }
  };

  const toggleRead = (item: RoleInboxItem) => {
    if (!inboxRole || !viewerId) return;
    if (item.read) {
      markRoleInboxItemUnread(item.id, inboxRole, viewerId);
      notify("Notificación marcada como no leída", "info");
    } else {
      markRoleInboxItemRead(item.id, inboxRole, viewerId);
      notify("Notificación marcada como leída", "success");
    }
  };

  const toggleArchive = (item: RoleInboxItem) => {
    if (!inboxRole || !viewerId) return;
    if (item.archived) {
      restoreRoleInboxItem(item.id, inboxRole, viewerId);
      notify("Notificación restaurada en la bandeja", "success");
    } else {
      archiveRoleInboxItem(item.id, inboxRole, viewerId);
      notify("Notificación archivada", "success");
    }
  };

  const confirmDelete = () => {
    if (!deleteTarget || !inboxRole || !viewerId) return;
    removeRoleInboxItem(deleteTarget.id, inboxRole, viewerId);
    if (selectedId === deleteTarget.id) setSelectedId(null);
    setDeleteTarget(null);
    notify("Notificación eliminada", "success");
  };

  const markAllRead = () => {
    if (!inboxRole || !viewerId) return;
    markAllRoleInboxRead(inboxRole, viewerId, trainerProfile);
    notify("Todas las notificaciones marcadas como leídas", "success");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-2">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
              Notificaciones
            </h1>
            <p className="mt-0.5 max-w-2xl text-sm text-stadio-gray dark:text-white/50">
              {copy.subtitle}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="En bandeja"
          value={String(activeItems.length)}
          icon={<Bell size={20} />}
        />
        <StatCard
          label="Sin leer"
          value={String(unreadCount)}
          icon={<Circle size={20} />}
        />
        <StatCard
          label="Comunicados"
          value={String(announcementCount)}
          icon={<Megaphone size={20} />}
        />
        <StatCard
          label="Archivadas"
          value={String(archivedCount)}
          icon={<Archive size={20} />}
        />
      </div>

      <Card>
        <CardBody className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-1">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray"
              />
              <Input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="Buscar notificaciones..."
                aria-label="Buscar notificaciones"
                className="pl-9"
              />
            </div>
            <Select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as StatusFilter);
                setPage(1);
              }}
              aria-label="Filtrar por estado"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <Select
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value as "all" | RoleInboxCategory);
                setPage(1);
              }}
              aria-label="Filtrar por categoría"
            >
              <option value="all">Todas las categorías</option>
              {availableCategories.map((category) => (
                <option key={category} value={category}>
                  {ROLE_INBOX_CATEGORY_LABELS[category]}
                </option>
              ))}
            </Select>
            <Select
              value={typeFilter}
              onChange={(event) => {
                setTypeFilter(event.target.value as "all" | NotificationCenterType);
                setPage(1);
              }}
              aria-label="Filtrar por tipo"
            >
              <option value="all">Todos los tipos</option>
              {(Object.keys(TYPE_META) as NotificationCenterType[]).map((type) => (
                <option key={type} value={type}>
                  {TYPE_META[type].label}
                </option>
              ))}
            </Select>
            <Select
              value={periodFilter}
              onChange={(event) => {
                setPeriodFilter(event.target.value as PeriodFilter);
                setPage(1);
              }}
              aria-label="Filtrar por fecha"
            >
              {PERIOD_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 dark:border-white/10">
            <p className="text-xs text-stadio-gray dark:text-white/40">
              {filtered.length} {filtered.length === 1 ? "notificación" : "notificaciones"}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-stadio-gray-dark hover:text-stadio-red dark:text-white/50"
                >
                  <RotateCcw size={13} /> Limpiar filtros
                </button>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={markAllRead}
                disabled={unreadCount === 0 || !canManage}
              >
                <CheckCheck size={14} /> MARCAR TODAS COMO LEÍDAS
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          {paged.length === 0 ? (
            <EmptyState
              title={
                statusFilter === "archived"
                  ? "No hay notificaciones archivadas"
                  : copy.emptyTitle
              }
              message={
                hasFilters ? "Prueba a cambiar o limpiar los filtros." : copy.emptyMessage
              }
            />
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-white/10">
              {paged.map((item) => {
                const meta = TYPE_META[item.type];
                const Icon = meta.icon;
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => openDetail(item)}
                    onKeyDown={(event) => {
                      if (event.target !== event.currentTarget) return;
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openDetail(item);
                      }
                    }}
                    className={`flex cursor-pointer flex-col gap-3 px-4 py-4 transition-colors hover:bg-stadio-gray-light/50 dark:hover:bg-white/5 sm:flex-row sm:items-start ${
                      !item.read && !item.archived
                        ? "bg-stadio-red/[0.025] dark:bg-white/[0.02]"
                        : ""
                    }`}
                  >
                    <span
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${meta.iconClass}`}
                    >
                      <Icon size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {!item.read && !item.archived && (
                          <span
                            className="h-2 w-2 shrink-0 rounded-full bg-stadio-red"
                            aria-label="Sin leer"
                          />
                        )}
                        <p className="text-sm font-bold text-stadio-black dark:text-white">
                          {item.title}
                        </p>
                        {item.archived && <Badge variant="neutral">Archivada</Badge>}
                        <Badge variant="neutral">
                          {ROLE_INBOX_CATEGORY_LABELS[item.category]}
                        </Badge>
                        <Badge variant={meta.variant}>
                          {item.typeLabel ?? meta.label}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-stadio-gray-dark dark:text-white/60">
                        {item.description}
                      </p>
                      <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-stadio-gray dark:text-white/40">
                        <Clock size={12} /> {formatNotificationTime(item.createdAt, now)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-1 self-end sm:self-start">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          toggleRead(item);
                        }}
                        className="rounded-lg p-2 text-stadio-gray-dark transition-colors hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
                        aria-label={item.read ? "Marcar como no leída" : "Marcar como leída"}
                        title={item.read ? "Marcar como no leída" : "Marcar como leída"}
                      >
                        {item.read ? <Circle size={16} /> : <Check size={16} />}
                      </button>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          toggleArchive(item);
                        }}
                        className="rounded-lg p-2 text-stadio-gray-dark transition-colors hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
                        aria-label={item.archived ? "Restaurar" : "Archivar"}
                        title={item.archived ? "Restaurar" : "Archivar"}
                      >
                        {item.archived ? <RotateCcw size={16} /> : <Archive size={16} />}
                      </button>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setDeleteTarget(item);
                        }}
                        className="rounded-lg p-2 text-stadio-gray-dark transition-colors hover:bg-red-50 hover:text-stadio-red dark:text-white/60 dark:hover:bg-red-950/30"
                        aria-label="Eliminar"
                        title="Eliminar"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>

      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />

      <Modal
        open={selected !== null}
        onClose={() => setSelectedId(null)}
        title="Detalle de la notificación"
        size="lg"
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={TYPE_META[selected.type].variant}>
                {selected.typeLabel ?? TYPE_META[selected.type].label}
              </Badge>
              <Badge variant="neutral">
                {ROLE_INBOX_CATEGORY_LABELS[selected.category]}
              </Badge>
              {selected.archived && <Badge variant="neutral">Archivada</Badge>}
              <span className="inline-flex items-center gap-1 text-xs text-stadio-gray dark:text-white/50">
                <Clock size={13} /> {formatNotificationTime(selected.createdAt, now)}
              </span>
            </div>

            <div className="rounded-xl bg-stadio-gray-light/70 p-4 dark:bg-white/5">
              <h3 className="text-base font-extrabold text-stadio-black dark:text-white">
                {selected.title}
              </h3>
              <p className="mt-1 text-sm text-stadio-gray-dark dark:text-white/70">
                {selected.description}
              </p>
            </div>

            <p className="text-sm leading-relaxed text-stadio-gray-dark dark:text-white/70">
              {selected.detail}
            </p>

            {selected.link && (
              <Link
                to={selected.link}
                onClick={() => setSelectedId(null)}
                className="inline-flex"
              >
                <Button variant="secondary" size="sm">
                  Abrir sección relacionada <ChevronRight size={15} />
                </Button>
              </Link>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-4 dark:border-white/10">
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => toggleRead(selected)}
                >
                  {selected.read ? (
                    <>
                      <Circle size={14} /> MARCAR COMO NO LEÍDA
                    </>
                  ) : (
                    <>
                      <Check size={14} /> MARCAR COMO LEÍDA
                    </>
                  )}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => toggleArchive(selected)}
                >
                  {selected.archived ? (
                    <>
                      <RotateCcw size={14} /> RESTAURAR
                    </>
                  ) : (
                    <>
                      <Archive size={14} /> ARCHIVAR
                    </>
                  )}
                </Button>
              </div>
              <Button
                variant="danger"
                size="sm"
                onClick={() => setDeleteTarget(selected)}
              >
                <Trash2 size={14} /> ELIMINAR
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Confirmation
        open={deleteTarget !== null}
        title="Eliminar notificación"
        message={`¿Eliminar "${deleteTarget?.title ?? ""}" de la bandeja? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
