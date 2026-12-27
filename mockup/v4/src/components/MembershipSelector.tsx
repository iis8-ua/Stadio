import { Check, CircleDot, Dumbbell, Lock, ShieldCheck, Trophy, UserCheck } from "lucide-react";
import { Badge } from "./Badge";
import { Card, CardBody } from "./Card";
import {
  MEMBERSHIP_ADDONS,
  MEMBERSHIP_BASE,
  getMembershipAddon,
  membershipLabel,
  type MembershipAddonId,
} from "../features/membership/membershipConfig";

const ADDON_ICONS: Record<MembershipAddonId, typeof Trophy> = {
  sct: Dumbbell,
  padel: Trophy,
  tennis: CircleDot,
  pt: UserCheck,
};

interface MembershipSelectorProps {
  addons: MembershipAddonId[];
  onToggle: (addon: MembershipAddonId, enabled: boolean) => void;
  disabled?: boolean;
  readOnly?: boolean;
}

/** Botones para activar o desactivar los complementos del tipo de socio. */
export function MembershipSelector({
  addons,
  onToggle,
  disabled = false,
  readOnly = false,
}: MembershipSelectorProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3 rounded-xl border border-stadio-red/20 bg-stadio-red/5 p-3 dark:border-red-900/50 dark:bg-red-950/20">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red">
          <ShieldCheck size={17} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-extrabold text-stadio-black dark:text-white">
              {MEMBERSHIP_BASE.label}
            </p>
          </div>
          <p className="mt-0.5 text-xs text-stadio-gray-dark dark:text-white/60">
            {MEMBERSHIP_BASE.description}
          </p>
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
          Complementos
        </p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {MEMBERSHIP_ADDONS.map((addon) => {
            const Icon = ADDON_ICONS[addon.id];
            const active = addons.includes(addon.id);
            return (
              <button
                key={addon.id}
                type="button"
                disabled={disabled || readOnly}
                aria-pressed={active}
                aria-readonly={readOnly || undefined}
                onClick={() => {
                  if (!readOnly) onToggle(addon.id, !active);
                }}
                className={`rounded-xl border p-3 text-left transition-colors ${
                  readOnly
                    ? "cursor-default"
                    : disabled
                      ? "cursor-not-allowed opacity-60"
                      : ""
                } ${
                  active
                    ? "border-stadio-red bg-stadio-red/5 ring-1 ring-stadio-red/20 dark:bg-stadio-red/10"
                    : `border-gray-200 bg-white dark:border-white/10 dark:bg-white/5 ${
                        readOnly ? "" : "hover:border-stadio-red/50"
                      }`
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-sm font-extrabold text-stadio-black dark:text-white">
                    <Icon size={15} className={active ? "text-stadio-red" : "text-stadio-gray"} />
                    {addon.label}
                  </span>
                  <span
                    className={`grid h-5 w-5 place-items-center rounded-md border ${
                      active
                        ? "border-stadio-red bg-stadio-red text-white"
                        : "border-gray-200 text-transparent dark:border-white/15"
                    }`}
                  >
                    <Check size={12} />
                  </span>
                </span>
                <span className="mt-1 block text-[11px] leading-snug text-stadio-gray dark:text-white/50">
                  {addon.description}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-[11px] text-stadio-gray dark:text-white/40">
        Tipo de socio actual: <span className="font-bold text-stadio-gray-dark dark:text-white/70">{membershipLabel(addons)}</span>
      </p>
    </div>
  );
}

export function MembershipBadges({
  addons,
  className = "",
}: {
  addons: MembershipAddonId[];
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      <Badge variant="info">{MEMBERSHIP_BASE.label}</Badge>
      {MEMBERSHIP_ADDONS.filter((addon) => addons.includes(addon.id)).map((addon) => (
        <Badge key={addon.id} variant="neutral">
          {addon.label}
        </Badge>
      ))}
    </div>
  );
}

/** Aviso reutilizable cuando el cliente no tiene el complemento necesario. */
export function MembershipRequiredNotice({ addon }: { addon: MembershipAddonId }) {
  const config = getMembershipAddon(addon);
  return (
    <Card>
      <CardBody className="flex flex-col items-center gap-3 py-10 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-stadio-red/10 text-stadio-red">
          <Lock size={22} />
        </span>
        <div>
          <h2 className="text-lg font-extrabold text-stadio-black dark:text-white">
            Disponible con el complemento {config?.label ?? addon}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-stadio-gray-dark dark:text-white/60">
            Tu tipo de socio actual no incluye esta sección. Activa el complemento
            {" "}
            <span className="font-bold text-stadio-black dark:text-white">
              {config?.label ?? addon}
            </span>{" "}
            para poder reservar. Puedes gestionarlo en recepción.
          </p>
          {config && (
            <p className="mx-auto mt-2 max-w-md text-xs text-stadio-gray dark:text-white/40">
              Incluye: {config.areas.join(" · ")}
            </p>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
