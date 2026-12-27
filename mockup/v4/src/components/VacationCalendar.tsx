import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, CalendarCheck2, AlertTriangle } from "lucide-react";
import { Card, CardHeader, CardBody } from "./Card";
import { Badge } from "./Badge";
import { ProfileAvatar } from "./ProfileAvatar";
import { Button } from "./Button";
import type { Employee, VacationPeriod } from "../types";
import { EMPLOYEE_ROLE_LABELS, roleLabel } from "../data/employees";
import {
  getAvailableVacationRoles,
  getVacationCalendarEmployees,
  type VacationRoleFilter,
} from "../features/employees/vacationFilters";

const WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];
const MONTHS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];
const selectClass =
  "rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-stadio-black px-2.5 py-1.5 text-xs font-bold text-stadio-black dark:text-white outline-none focus:border-stadio-red";

function dayInPeriod(p: VacationPeriod, year: number, monthIndex: number, day: number): boolean {
  const d = new Date(year, monthIndex, day).getTime();
  const start = new Date(`${p.start}T00:00:00`).getTime();
  const end = new Date(`${p.end}T23:59:59`).getTime();
  return d >= start && d <= end;
}

function fmtDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

interface Props {
  employees: Employee[];
  onSelectEmployee?: (e: Employee) => void;
}

export function VacationCalendar({ employees, onSelectEmployee }: Props) {
  const [today, setToday] = useState(() => new Date());
  const [monthIndex, setMonthIndex] = useState(() => new Date().getMonth());
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [roleFilter, setRoleFilter] = useState<VacationRoleFilter>("Todos");

  useEffect(() => {
    const tick = () => setToday(new Date());
    const id = window.setInterval(tick, 60_000);
    window.addEventListener("focus", tick);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", tick);
    };
  }, []);

  const active = useMemo(
    () => getVacationCalendarEmployees(employees, roleFilter),
    [employees, roleFilter]
  );
  const availableRoles = useMemo(
    () => getAvailableVacationRoles(employees),
    [employees]
  );
  const selectedRoleLabel =
    roleFilter === "Todos" ? "Todos los roles" : EMPLOYEE_ROLE_LABELS[roleFilter];
  const todayMonth = today.getMonth();
  const todayYear = today.getFullYear();
  const years = [todayYear - 1, todayYear, todayYear + 1];
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const lead = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
  const monthKey = `${MONTHS[monthIndex]} ${year}`;

  const vacationersThisMonth = active.filter((e) =>
    e.vacations.some((v) => {
      const start = new Date(`${v.start}T00:00:00`);
      const end = new Date(`${v.end}T23:59:59`);
      const first = new Date(year, monthIndex, 1);
      const last = new Date(year, monthIndex, daysInMonth);
      return start <= last && end >= first;
    })
  );

  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const vacationers = active.filter((e) => e.vacations.some((v) => dayInPeriod(v, year, monthIndex, day)));
    const working = active.length - vacationers.length;
    const date = new Date(year, monthIndex, day);
    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
    const isToday =
      year === todayYear && monthIndex === todayMonth && day === today.getDate();
    return { day, vacationers, working, isWeekend, isToday, uncovered: working === 0 };
  });

  const cells: (typeof days[number] | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...days,
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const goPrev = () => {
    if (monthIndex === 0) {
      setMonthIndex(11);
      setYear((y) => Math.max(years[0], y - 1));
    } else {
      setMonthIndex((m) => m - 1);
    }
  };
  const goNext = () => {
    if (monthIndex === 11) {
      setMonthIndex(0);
      setYear((y) => Math.min(years[years.length - 1], y + 1));
    } else {
      setMonthIndex((m) => m + 1);
    }
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title="CALENDARIO DE VACACIONES"
          subtitle={`Cobertura de personal por día · ${selectedRoleLabel}`}
          action={
            <div className="flex items-center gap-2">
              <button onClick={goPrev} className="rounded-lg p-2 text-stadio-gray-dark dark:text-white/60 hover:bg-stadio-gray-light dark:hover:bg-white/10" aria-label="Mes anterior">
                <ChevronLeft size={20} />
              </button>
              <select value={monthIndex} onChange={(e) => setMonthIndex(Number(e.target.value))} className={selectClass}>
                {MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
              </select>
              <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={selectClass}>
                {[...new Set([year, ...years])].sort((a, b) => a - b).map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
              <button onClick={goNext} className="rounded-lg p-2 text-stadio-gray-dark dark:text-white/60 hover:bg-stadio-gray-light dark:hover:bg-white/10" aria-label="Mes siguiente">
                <ChevronRight size={20} />
              </button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const now = new Date();
                  setToday(now);
                  setMonthIndex(now.getMonth());
                  setYear(now.getFullYear());
                }}
              >
                <CalendarCheck2 size={14} /> HOY
              </Button>
            </div>
          }
        />
        <CardBody>
          <div className="mb-4 flex flex-col gap-3 rounded-xl border border-gray-100 bg-stadio-gray-light/40 p-3 dark:border-white/10 dark:bg-white/5 sm:flex-row sm:items-center sm:justify-between">
            <label className="flex flex-wrap items-center gap-2 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
              <span className="font-bold uppercase tracking-wide text-stadio-gray">
                Filtrar por rol
              </span>
              <select
                value={roleFilter}
                onChange={(event) =>
                  setRoleFilter(event.target.value as VacationRoleFilter)
                }
                aria-label="Filtrar vacaciones por rol"
                className={selectClass}
              >
                <option value="Todos">Todos los roles</option>
                {availableRoles.map((role) => (
                  <option key={role} value={role}>
                    {EMPLOYEE_ROLE_LABELS[role]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-stadio-gray">
              <span className="h-2.5 w-2.5 rounded-full bg-stadio-green" /> En servicio
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-stadio-gray">
              <span className="h-2.5 w-2.5 rounded-full bg-stadio-red/70" /> Sin cobertura
            </span>
            <Badge variant="neutral"><AlertTriangle size={12} className="mr-1 inline" />Días sin empleados disponibles</Badge>
          </div>

          <div className="overflow-x-auto">
            <div className="grid min-w-[640px] grid-cols-7 gap-1.5">
              {WEEKDAYS.map((w) => (
                <div key={w} className="pb-1 text-center text-xs font-bold uppercase tracking-wider text-stadio-gray">
                  {w}
                </div>
              ))}
              {cells.map((cell, idx) =>
                cell ? (
                  <div
                    key={`${cell.day}-${idx}`}
                    className={`min-h-[84px] rounded-xl border p-2 ${
                      cell.isToday
                        ? "border-2 border-stadio-red ring-2 ring-stadio-red/20"
                        : cell.uncovered
                          ? "border-stadio-red/60 bg-stadio-red/10 dark:bg-red-950/40"
                          : "border-gray-100 dark:border-white/10 bg-white dark:bg-white/5"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold ${cell.isWeekend ? "text-stadio-gray" : "text-stadio-black dark:text-white"}`}>
                        {cell.day}
                      </span>
                      {cell.uncovered ? (
                        <AlertTriangle size={14} className="text-stadio-red" />
                    ) : (
                      <span className="text-[10px] font-bold text-stadio-green">{cell.working}</span>
                    )}
                  </div>
                  <div className="mt-2 space-y-1">
                    {cell.vacationers.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => onSelectEmployee?.(e)}
                        className="flex w-full items-center gap-1 rounded text-left hover:bg-stadio-gray-light/60 dark:hover:bg-white/5"
                        title={`${e.name} de vacaciones`}
                      >
                        <ProfileAvatar kind="employee" id={e.id} initials={e.initials} size="sm" />
                        <span className="truncate text-[10px] font-semibold text-stadio-gray-dark dark:text-white/60">{e.initials}</span>
                      </button>
                    ))}
                    {cell.vacationers.length === 0 && (
                      <p className="text-[10px] font-semibold text-stadio-green">Todos disponibles</p>
                    )}
                  </div>
                </div>
              ) : (
                <div key={`empty-${idx}`} className="min-h-[84px] rounded-xl border border-transparent" />
              )
            )}
            </div>
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="DE VACACIONES EN ESTE MES"
            subtitle={`${monthKey} · ${selectedRoleLabel}`}
          />
          <CardBody className="space-y-2">
            {vacationersThisMonth.length === 0 && (
              <p className="text-sm text-stadio-gray dark:text-white/50">Nadie de vacaciones en {monthKey.toLowerCase()}.</p>
            )}
            {vacationersThisMonth.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => onSelectEmployee?.(e)}
                className="flex w-full items-center gap-3 rounded-xl border border-gray-100 p-3 text-left transition-colors hover:bg-stadio-gray-light/60 dark:border-white/10 dark:hover:bg-white/5"
              >
                <ProfileAvatar kind="employee" id={e.id} initials={e.initials} size="sm" />
                <div className="flex-1">
                  <p className="text-sm font-bold text-stadio-black dark:text-white">{e.name}</p>
                  <p className="text-xs text-stadio-gray">{roleLabel(e.roles)}</p>
                </div>
                <div className="text-right">
                  {e.vacations
                    .filter((v) => {
                      const start = new Date(`${v.start}T00:00:00`);
                      const end = new Date(`${v.end}T23:59:59`);
                      const first = new Date(year, monthIndex, 1);
                      const last = new Date(year, monthIndex, daysInMonth);
                      return start <= last && end >= first;
                    })
                    .map((v) => (
                      <Badge key={v.id} variant="warning">{fmtDate(v.start)} - {fmtDate(v.end)}</Badge>
                    ))}
                </div>
              </button>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="SIN COBERTURA" subtitle={`${monthKey} · ${selectedRoleLabel}`} />
          <CardBody className="space-y-2">
            {days.filter((d) => d.uncovered).length === 0 && (
              <p className="text-sm text-stadio-gray dark:text-white/50">Todos los días tienen personal disponible.</p>
            )}
            {days
              .filter((d) => d.uncovered)
              .map((d) => (
                <div key={d.day} className="flex items-center gap-3 rounded-xl border border-stadio-red/40 bg-stadio-red/10 dark:bg-red-950/40 p-3">
                  <AlertTriangle size={16} className="text-stadio-red" />
                  <p className="text-sm font-bold text-stadio-black dark:text-white">
                    {d.day} {MONTHS[monthIndex]} {year}
                  </p>
                  <p className="ml-auto text-xs font-semibold text-stadio-red">Sin empleados</p>
                </div>
              ))}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}