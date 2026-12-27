import { useState } from "react";
import { Clock, Map, Plus, Users } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardHeader, CardBody } from "../Card";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Input, Select } from "../Input";
import { EmptyState } from "../EmptyState";
import type { FloorZone } from "../../features/facilities/floorPlanData";
import {
  latestRecord,
  maxZones,
  minZones,
  recordsForDate,
  totalPeople,
  zoneName,
  type OccupancyRecord,
} from "../../features/facilities/occupancyData";

const tooltipStyle = {
  backgroundColor: "#fff",
  border: "1px solid #e5e5e5",
  borderRadius: 12,
  fontSize: 12,
  fontWeight: 600,
  color: "#111",
};

const axisTick = { fontSize: 11, fill: "#8a8a8a" };

function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

interface OccupancyControlProps {
  records: OccupancyRecord[];
  zones: FloorZone[];
  selectedDate: string;
  selectedRecord: OccupancyRecord | null;
  selectedZoneId: string | null;
  canManage: boolean;
  registerDisabled?: boolean;
  viewOnPlanDisabled?: boolean;
  onDateChange: (date: string) => void;
  onTimeChange: (time: string) => void;
  onSelectRecord: (record: OccupancyRecord) => void;
  onSelectZone: (zoneId: string | null) => void;
  onRegister: () => void;
  onViewOnPlan: () => void;
}

export function OccupancyControl({
  records,
  zones,
  selectedDate,
  selectedRecord,
  selectedZoneId,
  canManage,
  registerDisabled = false,
  viewOnPlanDisabled = false,
  onDateChange,
  onTimeChange,
  onSelectRecord,
  onSelectZone,
  onRegister,
  onViewOnPlan,
}: OccupancyControlProps) {
  const [chartZoneId, setChartZoneId] = useState("total");
  const latest = latestRecord(records);
  const dateRecords = recordsForDate(records, selectedDate);
  const selected = selectedRecord ?? dateRecords[dateRecords.length - 1] ?? null;

  const maxList = selected ? maxZones(selected, zones) : [];
  const minList = selected ? minZones(selected, zones) : [];
  const maxText = maxList.map((zone) => `${zone.name} (${zone.people})`).join(" · ");
  const minText = minList.map((zone) => `${zone.name} (${zone.people})`).join(" · ");

  const chartData = dateRecords.map((record) => ({
    time: record.time,
    total: totalPeople(record),
    ...record.zones,
  }));

  return (
    <Card id="control-ocupacion" className="scroll-mt-24">
      <CardHeader title="CONTROL DE OCUPACIÓN" subtitle="Recuentos manuales por zona" />
      <CardBody className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          {canManage ? (
            <Button
              size="sm"
              onClick={onRegister}
              className="shrink-0 self-start sm:self-auto"
              disabled={registerDisabled}
              title={
                registerDisabled
                  ? "Termina la edición de la distribución para registrar ocupación."
                  : undefined
              }
            >
              <Plus size={14} /> REGISTRAR OCUPACIÓN
            </Button>
          ) : (
            <Badge variant="neutral">Solo consulta</Badge>
          )}
        </div>

        {records.length === 0 ? (
          <EmptyState
            title="Sin recuentos registrados"
            message="Registra el primer recuento de ocupación para consultar el total, las zonas y la evolución del día."
          />
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 p-3 dark:border-white/10">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                  Último recuento
                </p>
                {latest ? (
                  <p className="mt-0.5 text-sm font-bold text-stadio-black dark:text-white">
                    {formatDate(latest.date)} · {latest.time} · {totalPeople(latest)} personas ·{" "}
                    {latest.instructorName}
                  </p>
                ) : (
                  <p className="mt-0.5 text-xs text-stadio-gray">Sin datos</p>
                )}
              </div>
              {latest && (
                <Button variant="ghost" size="sm" onClick={() => onSelectRecord(latest)}>
                  VER ÚLTIMO
                </Button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                  Fecha
                </span>
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(event) => onDateChange(event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                  Hora
                </span>
                <Select
                  value={selected?.time ?? ""}
                  onChange={(event) => onTimeChange(event.target.value)}
                  disabled={dateRecords.length === 0}
                >
                  {dateRecords.length === 0 ? (
                    <option value="">Sin recuentos</option>
                  ) : (
                    dateRecords.map((record) => (
                      <option key={record.id} value={record.time}>
                        {record.time}
                      </option>
                    ))
                  )}
                </Select>
              </label>
              <div className="flex items-end">
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  onClick={onViewOnPlan}
                  disabled={!selected || viewOnPlanDisabled}
                  title={
                    viewOnPlanDisabled
                      ? "Termina la edición de la distribución para ver la ocupación en el plano."
                      : undefined
                  }
                >
                  <Map size={14} /> VER EN PLANO
                </Button>
              </div>
            </div>

            {!selected ? (
              <EmptyState
                title="Sin recuentos para esta fecha"
                message="Selecciona otra fecha o registra un nuevo recuento."
              />
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                      <Users size={12} /> Total
                    </div>
                    <p className="mt-1 text-xl font-extrabold text-stadio-black dark:text-white">
                      {totalPeople(selected)}
                    </p>
                    <p className="text-xs text-stadio-gray">personas</p>
                  </div>
                  <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                      Zona con más personas
                    </p>
                    <p className="mt-1 text-sm font-bold text-stadio-black dark:text-white">
                      {maxText || "Sin datos"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                      Zona con menos personas
                    </p>
                    <p className="mt-1 text-sm font-bold text-stadio-black dark:text-white">
                      {minText || "Sin datos"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                      <Clock size={12} /> Hora del recuento
                    </div>
                    <p className="mt-1 text-xl font-extrabold text-stadio-black dark:text-white">
                      {selected.time}
                    </p>
                    <p className="text-xs text-stadio-gray">{formatDate(selected.date)}</p>
                  </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-stadio-gray">
                          Recuento por zona
                        </p>
                        <p className="text-[11px] text-stadio-gray">
                          {selected.instructorName}
                        </p>
                      </div>
                      <Badge variant="neutral">{selected.time}</Badge>
                    </div>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-100 dark:border-white/10">
                          <th className="pb-2 text-left text-[11px] font-bold uppercase tracking-wide text-stadio-gray">
                            Zona
                          </th>
                          <th className="pb-2 text-right text-[11px] font-bold uppercase tracking-wide text-stadio-gray">
                            Personas
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {zones.map((zone) => {
                          const people = selected.zones[zone.id];
                          return (
                            <tr
                              key={zone.id}
                              onClick={() => onSelectZone(zone.id)}
                              className={`cursor-pointer border-b border-gray-50 transition-colors last:border-0 dark:border-white/5 ${
                                selectedZoneId === zone.id
                                  ? "bg-stadio-red/5"
                                  : "hover:bg-stadio-gray-light/50 dark:hover:bg-white/5"
                              }`}
                            >
                              <td className="py-2 text-xs font-semibold text-stadio-black dark:text-white">
                                {zone.name}
                              </td>
                              <td className="py-2 text-right text-sm font-bold text-stadio-black dark:text-white">
                                {typeof people === "number" ? people : "Sin datos"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-stadio-gray">
                        Evolución del día
                      </p>
                      <Select
                        value={chartZoneId}
                        onChange={(event) => setChartZoneId(event.target.value)}
                        className="w-40"
                        aria-label="Zona para la evolución"
                      >
                        <option value="total">Total</option>
                        {zones.map((zone) => (
                          <option key={zone.id} value={zone.id}>
                            {zone.name}
                          </option>
                        ))}
                      </Select>
                    </div>
                    {chartData.length < 2 ? (
                      <EmptyState
                        title="Sin evolución suficiente"
                        message="Se necesitan al menos dos recuentos del mismo día para mostrar la evolución."
                      />
                    ) : (
                      <ResponsiveContainer width="100%" height={200}>
                        <LineChart
                          data={chartData}
                          margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                          <XAxis
                            dataKey="time"
                            tick={axisTick}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            tick={axisTick}
                            axisLine={false}
                            tickLine={false}
                            width={32}
                            allowDecimals={false}
                          />
                          <Tooltip contentStyle={tooltipStyle} />
                          <Line
                            type="monotone"
                            dataKey={chartZoneId}
                            name={chartZoneId === "total" ? "Total" : zoneName(chartZoneId)}
                            stroke="#d71920"
                            strokeWidth={2.5}
                            dot={{ r: 3, fill: "#d71920" }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </CardBody>
    </Card>
  );
}
