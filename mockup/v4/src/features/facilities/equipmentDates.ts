import { formatDateShort } from "../../utils/date";

const MONTHS: Record<string, string> = {
  ene: "01",
  feb: "02",
  mar: "03",
  abr: "04",
  may: "05",
  jun: "06",
  jul: "07",
  ago: "08",
  sep: "09",
  oct: "10",
  nov: "11",
  dic: "12",
};

/** Convierte fechas ISO o del formato antiguo «15 Ago 2026» a YYYY-MM-DD. */
export function toEquipmentDateValue(value?: string): string {
  const raw = (value ?? "").trim();
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const match = /^(\d{1,2})\s+([A-Za-zÁÉÍÓÚáéíóúñÑ]{3,})\s+(\d{4})$/.exec(raw);
  if (!match) return "";
  const month = MONTHS[match[2].slice(0, 3).toLowerCase()];
  if (!month) return "";
  return `${match[3]}-${month}-${match[1].padStart(2, "0")}`;
}

export function formatEquipmentDate(value?: string): string {
  const iso = toEquipmentDateValue(value);
  if (!iso) return value?.trim() ?? "";
  return formatDateShort(iso);
}
