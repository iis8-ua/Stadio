import { useState } from "react";
import { FacilitiesSummary } from "../../components/admin/facilities/FacilitiesSummary";
import { FacilitiesEquipmentPanel } from "../../components/admin/facilities/FacilitiesEquipmentPanel";
import { FacilitiesSpacesPanel } from "../../components/admin/facilities/FacilitiesSpacesPanel";
import { FacilitiesMaintenancePanel } from "../../components/admin/facilities/FacilitiesMaintenancePanel";
import { FacilitiesIncidentsPanel } from "../../components/admin/facilities/FacilitiesIncidentsPanel";
import { OccupancyAnalyticsPanel } from "../../components/admin/facilities/OccupancyAnalyticsPanel";

type Tab = "summary" | "equipment" | "spaces" | "occupancy" | "maintenance" | "incidents";

const TABS: { id: Tab; label: string }[] = [
  { id: "summary", label: "RESUMEN" },
  { id: "equipment", label: "EQUIPAMIENTO" },
  { id: "spaces", label: "ESPACIOS" },
  { id: "occupancy", label: "OCUPACIÓN" },
  { id: "maintenance", label: "MANTENIMIENTO" },
  { id: "incidents", label: "INCIDENCIAS" },
];

export function AdminFacilities() {
  const [tab, setTab] = useState<Tab>("summary");
  const [maintenancePrefillId, setMaintenancePrefillId] = useState<string | null>(null);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">Instalaciones</h1>
        <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
          Equipamiento, espacios, mantenimiento e incidencias del club
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-gray-200 bg-white p-1 dark:border-white/10 dark:bg-stadio-black">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setMaintenancePrefillId(null);
              setTab(id);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              tab === id
                ? "bg-stadio-red text-white"
                : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "summary" && <FacilitiesSummary />}
      {tab === "equipment" && (
        <FacilitiesEquipmentPanel
          onCreateMaintenance={(equipment) => {
            setMaintenancePrefillId(equipment.id);
            setTab("maintenance");
          }}
        />
      )}
      {tab === "spaces" && <FacilitiesSpacesPanel />}
      {tab === "occupancy" && <OccupancyAnalyticsPanel />}
      {tab === "maintenance" && (
        <FacilitiesMaintenancePanel prefillEquipmentId={maintenancePrefillId} />
      )}
      {tab === "incidents" && <FacilitiesIncidentsPanel />}
    </div>
  );
}
