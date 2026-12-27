import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { Card, CardHeader, CardBody } from "./Card";
import { Button } from "./Button";
import type { FinishedTraining } from "../features/training/trainingHistory";
import { useClientTrainingHistory } from "../features/training/trainingLogs";
import { useCurrentClient } from "../features/auth/useCurrentClient";
import { downloadFile } from "../utils/download";
import { useToast } from "../hooks/useToast";

const MONTHS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

const MONTHS_SHORT = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

const WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];

type View = "months" | "year";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function stamp(d: Date): string {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
}

/** Genera un archivo .ics con los entrenamientos indicados. */
function buildIcs(workouts: FinishedTraining[]): string {
  const now = stamp(new Date());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//STADIO//Entrenamientos//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];
  for (const w of workouts) {
    const [y, m, d] = w.date.split("-").map(Number);
    const [hh, mm] = w.time.split(":").map(Number);
    const start = new Date(y, m - 1, d, hh, mm);
    const end = new Date(start.getTime() + w.duration * 60_000);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${w.id}@stadio`,
      `DTSTAMP:${now}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${w.routine}`,
      `DESCRIPTION:${w.goal} - ${w.duration} min`,
      "END:VEVENT"
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

/** Celdas de un mes (lunes primero): null son huecos. */
function monthCells(year: number, month: number): (number | null)[] {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstOffset = (new Date(year, month, 1).getDay() + 6) % 7;
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function ClientCalendar() {
  const { notify } = useToast();
  const client = useCurrentClient();
  const workouts = useClientTrainingHistory(client.id);
  const [view, setView] = useState<View>("months");

  const byDate = useMemo(() => {
    const map = new Map<string, FinishedTraining[]>();
    for (const w of workouts) {
      const list = map.get(w.date) ?? [];
      list.push(w);
      map.set(w.date, list);
    }
    return map;
  }, [workouts]);

  const [cursor, setCursor] = useState(() => {
    const latest = workouts[workouts.length - 1];
    if (latest) {
      const [y, m] = latest.date.split("-").map(Number);
      return new Date(y, m - 1, 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const yearWorkouts = workouts.filter((w) => Number(w.date.slice(0, 4)) === year);
  const monthWorkouts = workouts.filter((w) => {
    const [y, m] = w.date.split("-").map(Number);
    return y === year && m - 1 === month;
  });

  const periodLabel = view === "months" ? `${MONTHS[month]} ${year}` : String(year);

  const move = (delta: number) =>
    setCursor((c) =>
      view === "months"
        ? new Date(c.getFullYear(), c.getMonth() + delta, 1)
        : new Date(c.getFullYear() + delta, c.getMonth(), 1)
    );

  const download = () => {
    const list = (view === "months" ? monthWorkouts : yearWorkouts).slice();
    const fallback = list.length > 0 ? list : workouts;
    if (fallback.length === 0) {
      notify("No hay entrenamientos para descargar", "warning");
      return;
    }
    const name = view === "months" ? `${year}-${pad(month + 1)}` : String(year);
    downloadFile(`calendario-stadio-${name}.ics`, buildIcs(fallback), "text/calendar;charset=utf-8");
    notify("Calendario descargado");
  };

  return (
    <Card>
      <CardHeader
        title="CALENDARIO DE ENTRENAMIENTOS"
        subtitle={periodLabel}
        action={
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-stadio-gray-light/60 p-1 dark:border-white/10 dark:bg-stadio-black">
              {(["months", "year"] as View[]).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setView(v)}
                  aria-pressed={view === v}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors ${
                    view === v
                      ? "bg-stadio-red text-white"
                      : "text-stadio-gray-dark hover:bg-white dark:text-white/60 dark:hover:bg-white/10"
                  }`}
                >
                  {v === "months" ? "Meses" : "Año"}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => move(-1)}
              aria-label={view === "months" ? "Mes anterior" : "Año anterior"}
              className="rounded-lg p-1.5 text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => move(1)}
              aria-label={view === "months" ? "Mes siguiente" : "Año siguiente"}
              className="rounded-lg p-1.5 text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
            >
              <ChevronRight size={16} />
            </button>
            <Button variant="secondary" size="sm" onClick={download} aria-label="Descargar calendario">
              <Download size={16} />
            </Button>
          </div>
        }
      />
      <CardBody>
        {view === "months" ? (
          <div className="grid grid-cols-7 gap-1">
            {WEEKDAYS.map((w) => (
              <span key={w} className="pb-2 text-center text-[11px] font-bold uppercase tracking-wide text-stadio-gray">
                {w}
              </span>
            ))}
            {monthCells(year, month).map((day, i) => {
              if (day === null) return <div key={`empty-${i}`} />;
              const key = `${year}-${pad(month + 1)}-${pad(day)}`;
              const list = byDate.get(key);
              const trained = Boolean(list && list.length > 0);
              return (
                <div key={key} className="flex min-h-[62px] flex-col items-center rounded-lg p-1">
                  <span
                    className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${
                      trained ? "bg-stadio-red text-white" : "text-stadio-gray-dark dark:text-white/70"
                    }`}
                  >
                    {day}
                  </span>
                  {trained &&
                    list!.slice(0, 2).map((w) => (
                      <span
                        key={w.id}
                        title={w.routine}
                        className="mt-0.5 w-full truncate text-center text-[9px] font-semibold leading-tight text-stadio-red"
                      >
                        {w.routine}
                      </span>
                    ))}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {MONTHS.map((_, m) => (
              <div key={m} className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
                <p className="mb-2 text-xs font-bold text-stadio-black dark:text-white">{MONTHS_SHORT[m]}</p>
                <div className="grid grid-cols-7 gap-1">
                  {WEEKDAYS.map((w) => (
                    <span key={w} className="text-center text-[9px] font-bold text-stadio-gray">
                      {w}
                    </span>
                  ))}
                  {monthCells(year, m).map((day, i) => {
                    if (day === null) return <span key={`empty-${i}`} className="h-6 w-6" />;
                    const key = `${year}-${pad(m + 1)}-${pad(day)}`;
                    const list = byDate.get(key);
                    const trained = Boolean(list && list.length > 0);
                    return (
                      <span
                        key={key}
                        title={trained ? list![0].routine : undefined}
                        className={`grid h-6 w-6 place-items-center rounded text-[9px] font-semibold ${
                          trained
                            ? "bg-stadio-red text-white"
                            : "bg-stadio-gray-light text-stadio-gray dark:bg-white/10 dark:text-white/40"
                        }`}
                      >
                        {day}
                      </span>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardBody>
    </Card>
  );
}
