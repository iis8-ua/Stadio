import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, CalendarDays, TrendingDown, TrendingUp, Users } from "lucide-react";
import { Card, CardBody, CardHeader } from "../../Card";
import { EmptyState } from "../../EmptyState";
import { Select } from "../../Input";
import { useOccupancyRecords } from "../../../features/facilities/occupancyStore";
import { FLOOR_ZONES } from "../../../features/facilities/floorPlanData";
import {
  getAvailableOccupancyYears,
  getMonthlyOccupancy,
  type MonthlyOccupancySummary,
  type OccupancyMetric,
} from "../../../features/facilities/occupancyAnalytics";

const tooltipStyle = {
  backgroundColor: "#fff",
  border: "1px solid #e5e5e5",
  borderRadius: 12,
  fontSize: 12,
  fontWeight: 600,
  color: "#111",
};

const axisTick = { fontSize: 11, fill: "#8a8a8a" };

const METRIC_OPTIONS: {
  value: OccupancyMetric;
  label: string;
  dataKey: "average" | "peak" | "count";
  chartName: string;
}[] = [
  { value: "average", label: "Media de personas", dataKey: "average", chartName: "Media de personas" },
  { value: "peak", label: "Pico de personas", dataKey: "peak", chartName: "Pico de personas" },
  { value: "records", label: "Nº de recuentos", dataKey: "count", chartName: "Recuentos" },
];

function formatNumber(value: number): string {
  return value.toLocaleString("es-ES", { maximumFractionDigits: 1 });
}

function formatPeakRecord(summary: MonthlyOccupancySummary): string {
  if (!summary.peakRecord) return "—";
  const [year, month, day] = summary.peakRecord.date.split("-");
  return `${day}/${month}/${year} · ${summary.peakRecord.time} (${summary.peakRecord.people})`;
}

export function OccupancyAnalyticsPanel() {
  const records = useOccupancyRecords();
  const years = useMemo(() => getAvailableOccupancyYears(records), [records]);
  const latestYear = years[0] ?? new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(latestYear);
  const [zoneId, setZoneId] = useState("total");
  const [metric, setMetric] = useState<OccupancyMetric>("average");

  const effectiveYear = years.includes(selectedYear) ? selectedYear : latestYear;
  const yearOptions = years.includes(effectiveYear)
    ? years
    : [...years, effectiveYear].sort((a, b) => b - a);

  const monthly = useMemo(
    () => getMonthlyOccupancy(records, { year: effectiveYear, zoneId }),
    [records, effectiveYear, zoneId]
  );

  const metricOption =
    METRIC_OPTIONS.find((option) => option.value === metric) ?? METRIC_OPTIONS[0];
  const zoneLabel =
    zoneId === "total"
      ? "Todas las zonas"
      : FLOOR_ZONES.find((zone) => zone.id === zoneId)?.name ?? zoneId;

  const latest = monthly[monthly.length - 1];
  const previous = monthly[monthly.length - 2];
  const variation =
    latest && previous && previous.averagePeople > 0
      ? Math.round(
          ((latest.averagePeople - previous.averagePeople) / previous.averagePeople) * 1000
        ) / 10
      : null;

  const chartData = monthly.map((item) => ({
    shortLabel: item.shortLabel,
    label: item.label,
    average: item.averagePeople,
    peak: item.peakPeople,
    count: item.recordCount,
  }));

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title="OCUPACIÓN MENSUAL"
          subtitle="Comparativa de los recuentos manuales por mes"
          action={<BarChart3 size={18} className="text-stadio-gray" />}
        />
        <CardBody className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                Año
              </span>
              <Select
                value={String(effectiveYear)}
                onChange={(event) => setSelectedYear(Number(event.target.value))}
                aria-label="Año de ocupación"
              >
                {yearOptions.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </Select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                Zona
              </span>
              <Select
                value={zoneId}
                onChange={(event) => setZoneId(event.target.value)}
                aria-label="Zona de ocupación"
              >
                <option value="total">Todas las zonas (total)</option>
                {FLOOR_ZONES.map((zone) => (
                  <option key={zone.id} value={zone.id}>
                    {zone.name}
                  </option>
                ))}
              </Select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                Métrica
              </span>
              <Select
                value={metric}
                onChange={(event) => setMetric(event.target.value as OccupancyMetric)}
                aria-label="Métrica de ocupación"
              >
                {METRIC_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </label>
          </div>
        </CardBody>
      </Card>

      {records.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              title="Sin recuentos de ocupación"
              message="Registra recuentos desde el portal de sala para ver la comparativa mensual."
            />
          </CardBody>
        </Card>
      ) : monthly.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              title="Sin datos para estos filtros"
              message="No hay recuentos registrados para el año y la zona seleccionados."
            />
          </CardBody>
        </Card>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatBlock
              icon={Users}
              label="Media último mes"
              value={latest ? formatNumber(latest.averagePeople) : "—"}
              hint={latest?.label ?? "Sin datos"}
            />
            <StatBlock
              icon={BarChart3}
              label="Pico último mes"
              value={latest ? formatNumber(latest.peakPeople) : "—"}
              hint={latest?.label ?? "Sin datos"}
            />
            <StatBlock
              icon={CalendarDays}
              label="Recuentos último mes"
              value={latest ? String(latest.recordCount) : "—"}
              hint={latest?.label ?? "Sin datos"}
            />
            <StatBlock
              icon={variation !== null && variation < 0 ? TrendingDown : TrendingUp}
              label="Variación vs mes anterior"
              value={variation === null ? "—" : `${variation > 0 ? "+" : ""}${formatNumber(variation)} %`}
              hint={
                variation === null
                  ? "Sin mes anterior comparable"
                  : `${previous?.label ?? ""} → ${latest?.label ?? ""}`
              }
              tone={
                variation === null ? "neutral" : variation < 0 ? "error" : "success"
              }
            />
          </div>

          <Card>
            <CardHeader
              title="COMPARATIVA MENSUAL"
              subtitle={`${effectiveYear} · ${zoneLabel} · ${metricOption.label}`}
              action={<BarChart3 size={18} className="text-stadio-gray" />}
            />
            <CardBody>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={chartData}
                  margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                  <XAxis
                    dataKey="shortLabel"
                    tick={axisTick}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={axisTick}
                    axisLine={false}
                    tickLine={false}
                    width={40}
                    allowDecimals={metric !== "records"}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar
                    dataKey={metricOption.dataKey}
                    name={metricOption.chartName}
                    fill="#d71920"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={56}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="RESUMEN POR MES"
              subtitle={`${effectiveYear} · ${zoneLabel}`}
              action={<CalendarDays size={18} className="text-stadio-gray" />}
            />
            <CardBody>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 text-stadio-gray dark:border-white/10">
                      <th className="py-2 pr-3 font-semibold">Mes</th>
                      <th className="px-2 py-2 text-right font-semibold">Recuentos</th>
                      <th className="px-2 py-2 text-right font-semibold">Media</th>
                      <th className="px-2 py-2 text-right font-semibold">Pico</th>
                      <th className="px-2 py-2 text-right font-semibold">Mínimo</th>
                      <th className="pl-2 py-2 font-semibold">Mayor ocupación</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthly.map((item) => (
                      <tr
                        key={item.monthKey}
                        className="border-b border-gray-50 last:border-0 dark:border-white/5"
                      >
                        <td className="py-2 pr-3 font-bold text-stadio-black dark:text-white">
                          {item.label}
                        </td>
                        <td className="px-2 py-2 text-right font-semibold text-stadio-gray-dark dark:text-white/60">
                          {item.recordCount}
                        </td>
                        <td className="px-2 py-2 text-right font-semibold text-stadio-gray-dark dark:text-white/60">
                          {formatNumber(item.averagePeople)}
                        </td>
                        <td className="px-2 py-2 text-right font-semibold text-stadio-gray-dark dark:text-white/60">
                          {item.peakPeople}
                        </td>
                        <td className="px-2 py-2 text-right font-semibold text-stadio-gray-dark dark:text-white/60">
                          {item.minPeople}
                        </td>
                        <td className="pl-2 py-2 text-stadio-gray-dark dark:text-white/60">
                          {formatPeakRecord(item)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardBody>
          </Card>
        </>
      )}
    </div>
  );
}

function StatBlock({
  icon: Icon,
  label,
  value,
  hint,
  tone = "neutral",
}: {
  icon: typeof Users;
  label: string;
  value: string;
  hint: string;
  tone?: "neutral" | "success" | "error";
}) {
  const toneClass =
    tone === "success"
      ? "bg-stadio-green-bg text-stadio-green"
      : tone === "error"
        ? "bg-red-100 text-stadio-red dark:bg-red-950/40"
        : "bg-stadio-red/10 text-stadio-red";

  return (
    <Card>
      <CardBody className="p-4">
        <span className={`grid h-8 w-8 place-items-center rounded-lg ${toneClass}`}>
          <Icon size={16} />
        </span>
        <p className="mt-2 text-2xl font-extrabold text-stadio-black dark:text-white">{value}</p>
        <p className="text-xs font-semibold text-stadio-gray-dark dark:text-white/60">{label}</p>
        <p className="mt-0.5 text-[11px] text-stadio-gray dark:text-white/40">{hint}</p>
      </CardBody>
    </Card>
  );
}
