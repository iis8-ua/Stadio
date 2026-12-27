import { useState } from "react";
import { AlertTriangle, Building2, ClipboardList, LayoutDashboard, Wrench } from "lucide-react";
import { FacilitiesSummary } from "../../components/admin/facilities/FacilitiesSummary";
import { FacilitiesEquipmentPanel } from "../../components/admin/facilities/FacilitiesEquipmentPanel";
import { FacilitiesSpacesPanel } from "../../components/admin/facilities/FacilitiesSpacesPanel";
import { FacilitiesMaintenancePanel } from "../../components/admin/facilities/FacilitiesMaintenancePanel";
import { FacilitiesIncidentsPanel } from "../../components/admin/facilities/FacilitiesIncidentsPanel";

type Tab = "summary" | "equipment" | "spaces" | "maintenance" | "incidents";

const TABS: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "summary", label: "RESUMEN", icon: LayoutDashboard },
  { id: "equipment", label: "EQUIPAMIENTO", icon: Wrench },
  { id: "spaces", label: "ESPACIOS", icon: Building2 },
  { id: "maintenance", label: "MANTENIMIENTO", icon: ClipboardList },
  { id: "incidents", label: "INCIDENCIAS", icon: AlertTriangle },
];

export function AdminFacilities() {
  const [tab, setTab] = useState<Tab>("summary");

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">Instalaciones</h1>
        <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
          Equipamiento, espacios, mantenimiento e incidencias del club
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-gray-200 bg-white p-1 dark:border-white/10 dark:bg-stadio-black">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              tab === id
                ? "bg-stadio-red text-white"
                : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {tab === "summary" && <FacilitiesSummary />}
      {tab === "equipment" && <FacilitiesEquipmentPanel />}
      {tab === "spaces" && <FacilitiesSpacesPanel />}
      {tab === "maintenance" && <FacilitiesMaintenancePanel />}
      {tab === "incidents" && <FacilitiesIncidentsPanel />}
    </div>
  );
}
