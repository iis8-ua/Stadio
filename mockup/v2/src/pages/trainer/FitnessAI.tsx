import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  Ban,
  CalendarDays,
  CheckCircle2,
  Clock,
  ClipboardList,
  Database,
  LayoutGrid,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Users,
  Wrench,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { Badge } from "../../components/Badge";
import { severityVariant } from "../../features/facilities/incidents";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { FitnessRecommendationCard } from "../../components/ai/FitnessRecommendationCard";
import {
  categoryVariant,
  priorityLabel,
  priorityVariant,
  type BadgeVariant,
} from "../../features/ai/fitnessLabels";
import {
  getFitnessAnalysis,
  type EquipmentIssue,
  type OccupancyHourSummary,
  type OccupancyZoneSummary,
  type ReorganizationProposal,
} from "../../features/ai/fitnessAnalysis";
import { useEquipmentState, useIncidentState } from "../../features/facilities/facilitiesStore";
import { loadPlacements } from "../../features/facilities/floorPlanData";
import { useOccupancyRecords } from "../../features/facilities/occupancyStore";

function formatNumber(value: number | null, suffix = ""): string {
  if (value === null) return "Sin datos";
  return `${value.toLocaleString("es-ES", { maximumFractionDigits: 1 })}${suffix}`;
}

function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

function equipmentStatusVariant(status: string): BadgeVariant {
  if (status === "Disponible") return "success";
  if (status === "Mantenimiento") return "warning";
  if (status === "Fuera de servicio") return "error";
  return "neutral";
}

function trendLabel(direction: "up" | "down" | "stable" | "insufficient"): string {
  if (direction === "up") return "Al alza";
  if (direction === "down") return "A la baja";
  if (direction === "stable") return "Estable";
  return "Sin datos";
}

function trendVariant(direction: "up" | "down" | "stable" | "insufficient"): BadgeVariant {
  if (direction === "up") return "warning";
  if (direction === "down") return "success";
  return "neutral";
}

export function FitnessAI() {
  const equipment = useEquipmentState();
  const incidents = useIncidentState();
  const occupancyRecords = useOccupancyRecords();
  const [placements] = useState(() => loadPlacements());
  const analysis = useMemo(
    () => getFitnessAnalysis(equipment, incidents, occupancyRecords, placements),
    [equipment, incidents, occupancyRecords, placements]
  );
  const [showOther, setShowOther] = useState(false);
  const showOtherList = showOther || analysis.otherRecommendations.length <= 2;

  const { indicators } = analysis;
  const generalStatus =
    indicators.outOfService > 0 || indicators.safetyIncidents > 0
      ? { label: "Requiere atención", variant: "error" as const }
      : indicators.maintenance > 0
        ? { label: "Seguimiento", variant: "warning" as const }
        : { label: "Operativo", variant: "success" as const };

  const sortedZones = [...analysis.occupancy.zones].sort(
    (a, b) => (b.average ?? 0) - (a.average ?? 0)
  );
  const maxZoneAverage = Math.max(
    ...sortedZones.map((zone) => zone.average ?? 0),
    0
  );
  const maxHourAverage = Math.max(
    ...analysis.occupancy.hourly.map((entry) => entry.averageTotal),
    0
  );
  const equipmentIssues = analysis.equipmentIssues.filter(
    (issue) =>
      issue.incidentCount > 0 ||
      issue.maintenanceStatus === "overdue" ||
      issue.equipment.status !== "Disponible"
  );
  const peakHours = analysis.occupancy.peakHours
    .map((entry) => entry.hour)
    .join(", ");
  const peakDays = analysis.occupancy.peakDays
    .map((entry) => entry.weekday)
    .join(", ");
  const priority = analysis.priority;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
          Análisis inteligente · Sala
        </h1>
        <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
          Asistente de gestión de instalaciones basado en equipamiento, incidencias, mantenimiento
          y ocupación registrada.
        </p>
      </div>

      {priority ? (
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-br from-stadio-black to-gray-800 p-5 dark:from-red-900/60 dark:to-stadio-black sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-white/70">
                <Sparkles size={16} />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Prioridad principal · STADIO AI
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant={categoryVariant(priority.category)}>
                  {priority.category === "equipment"
                    ? "Equipamiento"
                    : priority.category === "occupancy"
                      ? "Ocupación"
                      : priority.category === "utilization"
                        ? "Utilización"
                        : priority.category === "safety"
                          ? "Seguridad"
                          : "Mantenimiento"}
                </Badge>
                <Badge variant={priorityVariant(priority.priority)} dot>
                  {priorityLabel(priority.priority)}
                </Badge>
              </div>
            </div>

            <h2 className="mt-3 text-lg font-extrabold leading-snug text-white sm:text-xl">
              {priority.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/70">
              {priority.problem}
            </p>
            <p className="mt-2 text-sm font-semibold leading-relaxed text-white/90">
              <span className="text-white/50">Recomendación:</span>{" "}
              {priority.recommendation}
            </p>

            <div className="mt-3 rounded-xl border border-white/10 bg-white/10 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/50">
                Evidencias calculadas
              </p>
              <ul className="mt-1.5 space-y-1">
                {priority.evidence.slice(0, 4).map((evidence, index) => (
                  <li
                    key={`${priority.id}-hero-${index}`}
                    className="flex items-start gap-2 text-xs leading-relaxed text-white/70"
                  >
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-red-400" />
                    {evidence}
                  </li>
                ))}
                {priority.evidence.length > 4 && (
                  <li className="text-xs text-white/50">
                    y {priority.evidence.length - 4} evidencias más.
                  </li>
                )}
              </ul>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11px] text-white/40">
                {priority.period
                  ? `Periodo analizado: ${priority.period}`
                  : "Datos disponibles de la sesión actual"}
              </p>
              {priority.action && (
                <Link to={priority.action.to}>
                  <Button variant="secondary" size="sm">
                    {priority.action.label}
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </Card>
      ) : (
        <Card>
          <CardBody>
            <div className="flex items-start gap-3 rounded-xl border border-green-100 bg-green-50/60 p-4 dark:border-green-900/40 dark:bg-green-950/20">
              <CheckCircle2 className="mt-0.5 shrink-0 text-stadio-green" size={20} />
              <div>
                <p className="text-sm font-bold text-stadio-black dark:text-white">
                  Sin recomendaciones urgentes
                </p>
                <p className="mt-1 text-xs text-stadio-gray dark:text-white/50">
                  No se han detectado patrones con evidencia suficiente para priorizar una
                  actuación. Revisa el análisis detallado y registra más datos si están disponibles.
                </p>
              </div>
            </div>
          </CardBody>
        </Card>
      )}

      <section className="space-y-2">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-stadio-gray">
              Resumen operativo
            </h2>
            <p className="mt-1 text-xs text-stadio-gray dark:text-white/40">
              Indicadores calculados con los datos actuales de la sala.
            </p>
          </div>
          <Badge variant={generalStatus.variant} dot>
            {generalStatus.label}
          </Badge>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="ESTADO DEL EQUIPAMIENTO"
              subtitle={`${indicators.totalEquipment} equipos inventariados`}
              action={<Wrench size={18} className="text-stadio-gray" />}
            />
            <CardBody className="space-y-2">
              <StatusRow
                icon={CheckCircle2}
                label="Disponibles"
                value={indicators.available}
                variant="success"
              />
              <StatusRow
                icon={Wrench}
                label="En mantenimiento"
                value={indicators.maintenance}
                variant="warning"
              />
              <StatusRow
                icon={AlertTriangle}
                label="Fuera de servicio"
                value={indicators.outOfService}
                variant="error"
              />
              <StatusRow
                icon={Ban}
                label="No disponibles"
                value={indicators.unavailable}
                variant="neutral"
              />
              <p className="pt-1 text-[11px] text-stadio-gray dark:text-white/40">
                Total inventariado: {indicators.totalEquipment}. Los estados no disponibles se
                contabilizan aparte de fuera de servicio.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="INCIDENCIAS"
              subtitle="Abiertas y en proceso se contabilizan por separado"
              action={<AlertTriangle size={18} className="text-stadio-gray" />}
            />
            <CardBody className="space-y-2">
              <StatusRow
                icon={AlertTriangle}
                label="Abiertas"
                value={indicators.openIncidents}
                variant="error"
              />
              <StatusRow
                icon={Clock}
                label="En proceso"
                value={indicators.inProgressIncidents}
                variant="warning"
              />
              <StatusRow
                icon={ClipboardList}
                label="Total pendientes"
                value={indicators.totalPendingIncidents}
                variant="neutral"
              />
              <p className="pt-1 text-[11px] text-stadio-gray dark:text-white/40">
                Total pendientes = abiertas + en proceso. No incluye las resueltas (
                {indicators.resolvedIncidents}).
              </p>
            </CardBody>
          </Card>
        </div>
      </section>

      <section className="space-y-2">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-stadio-gray">
            Recomendaciones prioritarias
          </h2>
          <p className="mt-1 text-xs text-stadio-gray dark:text-white/40">
            Ordenadas por prioridad e impacto potencial. La recomendación principal se muestra
            arriba.
          </p>
        </div>

        {analysis.recommendations.length > 1 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {analysis.recommendations.slice(1).map((recommendation) => (
              <FitnessRecommendationCard
                key={recommendation.id}
                recommendation={recommendation}
              />
            ))}
          </div>
        ) : (
          <Card>
            <CardBody>
              <p className="text-sm text-stadio-gray dark:text-white/50">
                No hay más recomendaciones prioritarias con la evidencia disponible.
              </p>
            </CardBody>
          </Card>
        )}
      </section>

      <section className="space-y-2">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-stadio-gray">
              Otras recomendaciones
            </h2>
            <p className="mt-1 text-xs text-stadio-gray dark:text-white/40">
              Recomendaciones de menor prioridad que no repiten las anteriores.
            </p>
          </div>
          {analysis.otherRecommendations.length > 2 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowOther((value) => !value)}
            >
              {showOther
                ? "Ocultar otras recomendaciones"
                : `Ver otras recomendaciones (${analysis.otherRecommendations.length})`}
            </Button>
          )}
        </div>

        {analysis.otherRecommendations.length === 0 ? (
          <Card>
            <CardBody>
              <p className="text-sm text-stadio-gray dark:text-white/50">
                No hay otras recomendaciones con evidencia suficiente.
              </p>
            </CardBody>
          </Card>
        ) : showOtherList ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {analysis.otherRecommendations.map((recommendation) => (
              <FitnessRecommendationCard
                key={recommendation.id}
                recommendation={recommendation}
                compact
              />
            ))}
          </div>
        ) : (
          <Card>
            <CardBody>
              <p className="text-sm text-stadio-gray dark:text-white/50">
                Hay{" "}
                {plural(
                  analysis.otherRecommendations.length,
                  "recomendación adicional",
                  "recomendaciones adicionales"
                )}
                . Pulsa «Ver otras recomendaciones» para consultarlas.
              </p>
            </CardBody>
          </Card>
        )}
      </section>

      <section className="space-y-2">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-stadio-gray">
            Análisis detallado
          </h2>
          <p className="mt-1 text-xs text-stadio-gray dark:text-white/40">
            Datos calculados, evidencias y limitaciones por área.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="EQUIPAMIENTO Y AVERÍAS"
              subtitle="Incidencias, recurrencia y señales por categoría"
              action={<Wrench size={18} className="text-stadio-gray" />}
            />
            <CardBody className="space-y-3">
              {equipmentIssues.length === 0 ? (
                <EmptyState
                  title="Sin patrones de avería"
                  message="No hay incidencias ni equipos con estados que requieran revisión."
                />
              ) : (
                <div className="space-y-2">
                  {equipmentIssues.map((issue) => (
                    <EquipmentIssueRow key={issue.equipment.id} issue={issue} />
                  ))}
                </div>
              )}

              <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-3 dark:border-amber-900/40 dark:bg-amber-950/20">
                <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                  Valoración de sustitución
                </p>
                <p className="mt-1 text-xs leading-relaxed text-stadio-gray-dark dark:text-white/60">
                  {analysis.assessments.replacement}
                </p>
              </div>

              {analysis.categoryIssues.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                    Categorías con más señales
                  </p>
                  <div className="mt-1.5 space-y-1">
                    {analysis.categoryIssues
                      .filter(
                        (category) =>
                          category.incidentCount > 0 ||
                          category.safetyIncidentCount > 0 ||
                          category.overdueMaintenanceCount > 0
                      )
                      .slice(0, 3)
                      .map((category) => (
                        <div
                          key={category.type}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-stadio-gray-light px-2.5 py-2 text-xs dark:bg-white/5"
                        >
                          <span className="font-semibold text-stadio-black dark:text-white">
                            {category.type}
                          </span>
                          <span className="text-stadio-gray">
                            {plural(category.equipmentCount, "equipo", "equipos")} ·{" "}
                            {plural(category.incidentCount, "incidencia", "incidencias")} ·{" "}
                            {plural(
                              category.overdueMaintenanceCount,
                              "revisión vencida",
                              "revisiones vencidas"
                            )}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="OCUPACIÓN Y DISTRIBUCIÓN"
              subtitle={
                analysis.occupancy.hasData
                  ? `${plural(
                      analysis.occupancy.recordCount,
                      "recuento",
                      "recuentos"
                    )} · ${plural(
                      analysis.occupancy.dateCount,
                      "fecha",
                      "fechas"
                    )}`
                  : "Sin recuentos en la sesión actual"
              }
              action={<Users size={18} className="text-stadio-gray" />}
            />
            <CardBody className="space-y-3">
              {!analysis.occupancy.hasData ? (
                <>
                  <EmptyState
                    title="Sin datos de ocupación"
                    message="No hay recuentos registrados en esta sesión. El análisis de zonas, horas punta y tendencias se activará cuando existan recuentos."
                  />
                  <div className="flex justify-center">
                    <Link to="/trainer/floor#control-ocupacion">
                      <Button variant="secondary" size="sm">
                        Registrar ocupación
                      </Button>
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <Metric
                      label="Media total"
                      value={formatNumber(analysis.occupancy.totalAverage, " personas")}
                    />
                    <Metric
                      label="Máximo registrado"
                      value={formatNumber(analysis.occupancy.totalMax, " personas")}
                    />
                    <Metric label="Horas punta" value={peakHours || "Sin datos"} />
                    <Metric label="Días punta" value={peakDays || "Sin datos"} />
                  </div>

                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                      Comparación relativa por zona
                    </p>
                    <div className="mt-1.5 space-y-2">
                      {sortedZones.map((zone) => (
                        <ZoneBar
                          key={zone.zoneId}
                          zone={zone}
                          maxAverage={maxZoneAverage}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                      Evolución media por hora
                    </p>
                    <div className="mt-1.5 space-y-1">
                      {analysis.occupancy.hourly.map((entry) => (
                        <HourBar
                          key={entry.hour}
                          entry={entry}
                          maxAverage={maxHourAverage}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                      Media por día de la semana
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {analysis.occupancy.weekdays.map((day) => (
                        <Badge key={day.weekday} variant="neutral">
                          {day.weekday}: {day.averageTotal}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    {analysis.occupancy.notes.map((note) => (
                      <p
                        key={note}
                        className="text-[11px] leading-relaxed text-stadio-gray dark:text-white/40"
                      >
                        {note}
                      </p>
                    ))}
                  </div>
                </>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="MANTENIMIENTO PREVENTIVO"
              subtitle="Revisiones vencidas y próximas"
              action={<CalendarDays size={18} className="text-stadio-gray" />}
            />
            <CardBody className="space-y-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                  Vencidas ({analysis.maintenance.overdue.length})
                </p>
                {analysis.maintenance.overdue.length === 0 ? (
                  <p className="mt-1 text-xs text-stadio-gray dark:text-white/50">
                    Sin revisiones vencidas.
                  </p>
                ) : (
                  <div className="mt-1.5 space-y-1">
                    {analysis.maintenance.overdue.map((issue) => (
                      <div
                        key={issue.equipment.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-100 bg-red-50/60 px-2.5 py-2 text-xs dark:border-red-900/40 dark:bg-red-950/20"
                      >
                        <span className="font-semibold text-stadio-black dark:text-white">
                          {issue.equipment.name}
                        </span>
                        <span className="text-stadio-red">
                          {issue.daysUntilMaintenance !== null
                            ? `${Math.abs(issue.daysUntilMaintenance)} días vencida`
                            : "Sin fecha"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                  Próximas 30 días ({analysis.maintenance.upcoming.length})
                </p>
                {analysis.maintenance.upcoming.length === 0 ? (
                  <p className="mt-1 text-xs text-stadio-gray dark:text-white/50">
                    Sin revisiones en los próximos 30 días.
                  </p>
                ) : (
                  <div className="mt-1.5 space-y-1">
                    {analysis.maintenance.upcoming.map((issue) => (
                      <div
                        key={issue.equipment.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-stadio-gray-light px-2.5 py-2 text-xs dark:bg-white/5"
                      >
                        <span className="font-semibold text-stadio-black dark:text-white">
                          {issue.equipment.name}
                        </span>
                        <span className="text-stadio-gray">
                          {issue.nextMaintenanceDate ?? "Sin fecha"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <p className="text-[11px] leading-relaxed text-stadio-gray dark:text-white/40">
                {analysis.assessments.resolution}
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="SEGURIDAD"
              subtitle="Incidencias marcadas como riesgo"
              action={<ShieldAlert size={18} className="text-stadio-gray" />}
            />
            <CardBody className="space-y-2">
              {analysis.safety.incidents.length === 0 ? (
                <p className="text-sm text-stadio-gray dark:text-white/50">
                  Sin incidencias de seguridad registradas.
                </p>
              ) : (
                analysis.safety.incidents.map((incident) => {
                  const issue = analysis.equipmentIssues.find(
                    (entry) =>
                      entry.equipment.name.trim().toLowerCase() ===
                      incident.location.trim().toLowerCase()
                  );
                  return (
                    <div
                      key={incident.id}
                      className="rounded-xl border border-red-100 bg-red-50/60 p-3 dark:border-red-900/40 dark:bg-red-950/20"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold text-stadio-black dark:text-white">
                          {incident.title}
                        </p>
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <Badge variant={severityVariant(incident.severity)}>
                            {incident.severity}
                          </Badge>
                          <Badge variant="error">{incident.status}</Badge>
                        </div>
                      </div>
                      <p className="mt-1 text-xs text-stadio-gray">
                        {incident.location} · {incident.date}
                      </p>
                      <p className="mt-1 text-xs text-stadio-gray-dark dark:text-white/60">
                        {incident.description}
                      </p>
                      {issue && (
                        <p className="mt-1 text-[11px] font-semibold text-stadio-red">
                          Estado actual del equipo: {issue.equipment.status}
                          {issue.daysSinceLastOpenIncident !== null
                            ? ` · ${issue.daysSinceLastOpenIncident} días desde la incidencia`
                            : ""}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
              <p className="text-[11px] leading-relaxed text-stadio-gray dark:text-white/40">
                STADIO AI no autoriza el uso de equipos ni sustituye una revisión técnica. Las
                decisiones de bloqueo o reparación corresponden al responsable de mantenimiento.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="TENDENCIAS"
              subtitle="Comparación de periodos equivalentes"
              action={<TrendingUp size={18} className="text-stadio-gray" />}
            />
            <CardBody className="space-y-3">
              <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-stadio-black dark:text-white">
                    Incidencias · últimos 60 días
                  </p>
                  <Badge variant={trendVariant(analysis.incidentTrend.direction)} dot>
                    {trendLabel(analysis.incidentTrend.direction)}
                  </Badge>
                </div>
                <p className="mt-1 text-lg font-extrabold text-stadio-black dark:text-white">
                  {analysis.incidentTrend.currentCount} vs{" "}
                  {analysis.incidentTrend.previousCount}
                </p>
                <p className="text-[11px] text-stadio-gray">
                  {analysis.incidentTrend.currentPeriod} frente a{" "}
                  {analysis.incidentTrend.previousPeriod}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-stadio-gray dark:text-white/40">
                  {analysis.incidentTrend.note}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                  Ocupación por zona
                </p>
                {analysis.occupancy.trends.length === 0 ? (
                  <p className="mt-1 text-xs text-stadio-gray dark:text-white/50">
                    {analysis.occupancy.hasData
                      ? "Todavía no hay dos semanas con recuentos suficientes para comparar tendencias."
                      : "Sin recuentos de ocupación para analizar tendencias."}
                  </p>
                ) : (
                  <div className="mt-1.5 space-y-1">
                    {analysis.occupancy.trends.map((trend) => (
                      <div
                        key={trend.zoneId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-stadio-gray-light px-2.5 py-2 text-xs dark:bg-white/5"
                      >
                        <span className="font-semibold text-stadio-black dark:text-white">
                          {trend.zoneName}
                        </span>
                        <Badge variant={trendVariant(trend.direction)} dot>
                          {trendLabel(trend.direction)}
                        </Badge>
                        <span className="w-full text-[11px] text-stadio-gray">
                          {trend.evidence}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="PREDICCIÓN DE AFLUENCIA"
              subtitle="Estimación basada en el historial registrado"
              action={<Activity size={18} className="text-stadio-gray" />}
            />
            <CardBody className="space-y-3">
              {analysis.prediction.hasEnoughData ? (
                <>
                  <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3 dark:border-blue-900/40 dark:bg-blue-950/20">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                        Ventana de mayor afluencia histórica
                      </p>
                      <Badge variant="info">Estimación</Badge>
                    </div>
                    <p className="mt-1 text-sm font-extrabold text-stadio-black dark:text-white">
                      {peakDays || "Sin día definido"} · {peakHours || "Sin hora definida"}
                    </p>
                    <p className="mt-1 text-xs text-stadio-gray-dark dark:text-white/60">
                      {analysis.prediction.note}
                    </p>
                    {sortedZones[0] && sortedZones[0].average !== null && (
                      <p className="mt-1 text-[11px] text-stadio-gray dark:text-white/50">
                        Zona con mayor ocupación media: {sortedZones[0].zoneName} ·{" "}
                        {formatNumber(sortedZones[0].average, " personas")}.
                      </p>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Metric
                      label="Recuentos usados"
                      value={String(analysis.prediction.sampleSize)}
                    />
                    <Metric label="Fechas" value={String(analysis.prediction.dateCount)} />
                  </div>
                </>
              ) : (
                <EmptyState
                  title="Historial insuficiente"
                  message={analysis.prediction.note}
                />
              )}
            </CardBody>
          </Card>
        </div>
      </section>

      <Card>
        <CardHeader
          title="UTILIZACIÓN Y PROPUESTAS DE PLANO"
          subtitle="Uso por zona y reorganización consultiva"
          action={<LayoutGrid size={18} className="text-stadio-gray" />}
        />
        <CardBody className="space-y-3">
          <p className="rounded-xl border border-blue-100 bg-blue-50/60 p-3 text-xs leading-relaxed text-stadio-gray-dark dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-white/60">
            {analysis.assessments.individualUsage}
          </p>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {analysis.equipmentByZone.map((zone) => {
              const occupancyZone = analysis.occupancy.zones.find(
                (item) => item.zoneId === zone.zoneId
              );
              return (
                <div
                  key={zone.zoneId}
                  className="rounded-xl border border-gray-100 p-3 dark:border-white/10"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-stadio-black dark:text-white">
                      {zone.zoneName}
                    </p>
                    <Badge variant="neutral">
                      {plural(zone.equipmentCount, "equipo", "equipos")}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-stadio-gray">
                    {zone.equipmentNames.join(", ") || "Sin equipamiento registrado"}
                  </p>
                  <p className="mt-1 text-[11px] text-stadio-gray dark:text-white/40">
                    {analysis.occupancy.hasData &&
                    occupancyZone &&
                    occupancyZone.average !== null
                      ? `Media ${formatNumber(occupancyZone.average, " personas")} · máximo ${formatNumber(
                          occupancyZone.max,
                          " personas"
                        )}. Sin uso individual por máquina.`
                      : "Sin recuentos de ocupación para esta zona. Sin uso individual por máquina."}
                  </p>
                </div>
              );
            })}
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
              Propuestas de reorganización
            </p>
            {analysis.proposals.length === 0 ? (
              <div className="mt-1.5">
                <EmptyState
                  title="Sin propuestas justificadas"
                  message={
                    analysis.occupancy.hasData
                      ? "No se ha detectado una oportunidad de reorganización con evidencia suficiente en los recuentos actuales."
                      : "Se necesitan recuentos de ocupación para justificar cambios de distribución. Regístralos en Sala → Control de ocupación."
                  }
                />
                {!analysis.occupancy.hasData && (
                  <div className="flex justify-center">
                    <Link to="/trainer/floor#control-ocupacion">
                      <Button variant="secondary" size="sm">
                        Registrar ocupación
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-1.5 space-y-3">
                {analysis.proposals.map((proposal) => (
                  <ProposalCard key={proposal.id} proposal={proposal} />
                ))}
              </div>
            )}
          </div>

          <p className="text-[11px] leading-relaxed text-stadio-gray dark:text-white/40">
            Las propuestas no modifican el plano automáticamente ni ejecutan compras, retiradas o
            sustituciones. Requieren validación y aprobación del responsable correspondiente.
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="COBERTURA DE DATOS"
          subtitle={`Análisis calculado el ${analysis.analyzedAt}`}
          action={<Database size={18} className="text-stadio-gray" />}
        />
        <CardBody className="space-y-3">
          <div className="grid gap-3 lg:grid-cols-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-green">
                Disponible
              </p>
              <ul className="mt-1.5 space-y-1">
                {analysis.dataCoverage.available.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-1.5 text-[11px] leading-relaxed text-stadio-gray-dark dark:text-white/60"
                  >
                    <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-stadio-green" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-amber">
                Necesario del backend
              </p>
              <ul className="mt-1.5 space-y-1">
                {analysis.dataCoverage.missing.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-1.5 text-[11px] leading-relaxed text-stadio-gray-dark dark:text-white/60"
                  >
                    <AlertTriangle size={13} className="mt-0.5 shrink-0 text-stadio-amber" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-3 dark:border-amber-900/40 dark:bg-amber-950/20">
            <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
              Cómo se genera este análisis
            </p>
            <p className="mt-1 text-xs leading-relaxed text-stadio-gray-dark dark:text-white/60">
              Las cantidades, medias, porcentajes y comparaciones son cálculos verificables sobre
              los datos disponibles. Las recomendaciones son interpretaciones deterministas de
              STADIO AI basadas en esos cálculos; no se han inventado valores. La integración actual
              no utiliza un proveedor LLM externo: cuando se conecte, deberá recibir estos datos
              calculados y devolver interpretaciones sin inventar estadísticas.
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-stadio-gray dark:text-white/40">
              Criterios iniciales configurables: tendencia ±10% entre semanas comparables;
              revisión próxima ≤30 días; predicción con ≥6 recuentos en ≥3 fechas y ≥2 días de la
              semana; saturación recurrente con ≥2 recuentos iguales o superiores al aforo
              configurado.
            </p>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

function StatusRow({
  icon: Icon,
  label,
  value,
  variant,
}: {
  icon: typeof CheckCircle2;
  label: string;
  value: number;
  variant: BadgeVariant;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-stadio-gray-light px-3 py-2.5 dark:bg-white/5">
      <span className="inline-flex items-center gap-2 text-sm text-stadio-gray-dark dark:text-white/70">
        <Icon
          size={16}
          className={
            variant === "success"
              ? "text-stadio-green"
              : variant === "warning"
                ? "text-stadio-amber"
                : variant === "error"
                  ? "text-stadio-red"
                  : "text-stadio-gray"
          }
        />
        {label}
      </span>
      <span className="text-sm font-extrabold text-stadio-black dark:text-white">{value}</span>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-stadio-gray-light p-2.5 dark:bg-white/5">
      <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
        {label}
      </p>
      <p className="mt-0.5 text-sm font-extrabold text-stadio-black dark:text-white">{value}</p>
    </div>
  );
}

function ZoneBar({
  zone,
  maxAverage,
}: {
  zone: OccupancyZoneSummary;
  maxAverage: number;
}) {
  const width =
    maxAverage > 0 && zone.average !== null
      ? Math.max(2, Math.round((zone.average / maxAverage) * 100))
      : 0;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-stadio-black dark:text-white">
          {zone.zoneName}
        </span>
        <span className="text-stadio-gray">
          {formatNumber(zone.average)} media · {formatNumber(zone.max)} máx
        </span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
        <div
          className="h-full rounded-full bg-stadio-red"
          style={{ width: `${width}%` }}
        />
      </div>
      <div className="mt-0.5 flex flex-wrap items-center justify-between gap-1 text-[10px] text-stadio-gray">
        <span>
          {zone.capacity !== null
            ? `Aforo configurado: ${zone.capacity}`
            : "Sin aforo configurado"}
        </span>
        {zone.capacity !== null && (
          <span>
            {zone.averagePct !== null ? `${zone.averagePct}% media` : "Sin media"} ·{" "}
            {zone.maxPct !== null ? `${zone.maxPct}% máximo` : "Sin máximo"}
          </span>
        )}
      </div>
    </div>
  );
}

function HourBar({
  entry,
  maxAverage,
}: {
  entry: OccupancyHourSummary;
  maxAverage: number;
}) {
  const width =
    maxAverage > 0
      ? Math.max(2, Math.round((entry.averageTotal / maxAverage) * 100))
      : 0;
  return (
    <div className="flex items-center gap-2">
      <span className="w-12 shrink-0 text-[11px] font-semibold text-stadio-gray">
        {entry.hour}
      </span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
        <div
          className="h-full rounded-full bg-stadio-red/70"
          style={{ width: `${width}%` }}
        />
      </div>
      <span className="w-14 shrink-0 text-right text-[11px] font-bold text-stadio-black dark:text-white">
        {entry.averageTotal}
      </span>
    </div>
  );
}

function EquipmentIssueRow({ issue }: { issue: EquipmentIssue }) {
  return (
    <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-stadio-black dark:text-white">
            {issue.equipment.name}
          </p>
          <p className="text-xs text-stadio-gray">
            {issue.equipment.type} · {issue.equipment.location}
          </p>
        </div>
        <Badge variant={equipmentStatusVariant(issue.equipment.status)}>
          {issue.equipment.status}
        </Badge>
      </div>
      <div className="mt-2 grid gap-1 text-[11px] text-stadio-gray dark:text-white/50 sm:grid-cols-2">
        <span>
          {plural(issue.incidentCount, "incidencia", "incidencias")} ·{" "}
          {issue.safetyIncidentCount} de seguridad
        </span>
        <span>
          Última incidencia: {issue.lastIncidentTitle ?? "Sin incidencias"}
          {issue.lastIncidentDate ? ` (${issue.lastIncidentDate})` : ""}
        </span>
        <span>
          Última revisión: {issue.lastMaintenanceDate ?? "Sin fecha"}
          {issue.daysSinceLastMaintenance !== null
            ? ` (${plural(issue.daysSinceLastMaintenance, "día", "días")})`
            : ""}
        </span>
        <span>
          Próxima revisión: {issue.nextMaintenanceDate ?? "Sin fecha"}
        </span>
        <span>
          {issue.daysSinceLastOpenIncident !== null
            ? `${plural(
                issue.daysSinceLastOpenIncident,
                "día",
                "días"
              )} desde incidencia abierta`
            : "Sin incidencias abiertas"}
        </span>
      </div>
      {issue.maintenanceStatus === "overdue" && (
        <p className="mt-1 text-[11px] font-semibold text-stadio-red">
          Revisión vencida
          {issue.daysUntilMaintenance !== null
            ? ` hace ${plural(
                Math.abs(issue.daysUntilMaintenance),
                "día",
                "días"
              )}`
            : ""}
          .
        </p>
      )}
    </div>
  );
}

function ProposalCard({ proposal }: { proposal: ReorganizationProposal }) {
  return (
    <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-sm font-bold text-stadio-black dark:text-white">
          {proposal.zone}
        </p>
        <Badge variant="info">Propuesta consultiva</Badge>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-stadio-gray-dark dark:text-white/60">
        <span className="font-semibold text-stadio-black dark:text-white">Problema:</span>{" "}
        {proposal.problem}
      </p>
      <div className="mt-2 rounded-lg bg-stadio-gray-light p-2.5 dark:bg-white/5">
        <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
          Evidencias
        </p>
        <ul className="mt-1 space-y-1">
          {proposal.evidence.map((evidence, index) => (
            <li
              key={`${proposal.id}-${index}`}
              className="flex items-start gap-1.5 text-[11px] text-stadio-gray-dark dark:text-white/60"
            >
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-stadio-red" />
              {evidence}
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-stadio-gray-dark dark:text-white/60">
        <span className="font-semibold text-stadio-black dark:text-white">
          Cambio recomendado:
        </span>{" "}
        {proposal.change}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-stadio-gray-dark dark:text-white/60">
        <span className="font-semibold text-stadio-black dark:text-white">
          Beneficio esperado:
        </span>{" "}
        {proposal.benefit}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-stadio-gray-dark dark:text-white/60">
        <span className="font-semibold text-stadio-black dark:text-white">
          Limitaciones:
        </span>{" "}
        {proposal.limitations}
      </p>
      <Link
        to={proposal.action.to}
        className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-stadio-red hover:underline"
      >
        {proposal.action.label}
      </Link>
    </div>
  );
}
