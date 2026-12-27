import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CircleDot,
  Clock,
  CreditCard,
  Dumbbell,
  Info,
  Trophy,
  Users,
} from "lucide-react";
import { BackButton } from "../../components/BackButton";
import { ProfileAvatar } from "../../components/ProfileAvatar";
import { findEmployeeByName } from "../../data/employees";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { DatePicker } from "../../components/DatePicker";
import { EmptyState } from "../../components/EmptyState";
import { MembershipRequiredNotice } from "../../components/MembershipSelector";
import { Modal } from "../../components/Modal";
import { useCurrentClient } from "../../features/auth/useCurrentClient";
import { addonForSport } from "../../features/membership/membershipConfig";
import { useClientMembership } from "../../features/membership/membershipStore";
import {
  ENGLISH_PERSONAL_TRAINING_RATES,
  MODALITY_LABELS,
  NORMAL_PERSONAL_TRAINING_RATES,
  PERSONAL_TRAINING_DURATION,
  SPORT_INFO,
  SPORTS,
  getTrainersForSport,
  type ParticipantCount,
} from "../../features/sports/sportsConfig";
import {
  createPersonalTrainingReservation,
  getParticipantLabel,
  getRemainingBonusSessions,
  useSportsBonuses,
  useSportsReservations,
} from "../../features/sports/sportsReservations";
import {
  getPersonalTrainingPrice,
  getTrainerBookableDates,
  getTrainerSlots,
  type TrainerSlot,
} from "../../features/sports/sportsSchedule";
import { formatDateShort } from "../../utils/date";
import { useToast } from "../../hooks/useToast";
import type {
  SportsBonus,
  SportsModality,
  SportsReservation,
  SportsTrainer,
  SportType,
} from "../../types";

const SPORT_ICONS: Record<SportType, typeof Trophy> = {
  padel: Trophy,
  tennis: CircleDot,
};

const PARTICIPANT_OPTIONS: { value: ParticipantCount; label: string; description: string }[] = [
  { value: 1, label: "Individual", description: "1 persona" },
  { value: 2, label: "Pareja", description: "2 personas" },
  { value: 3, label: "Trío", description: "3 personas" },
];

const MODALITY_OPTIONS: { value: SportsModality; sessions: number }[] = [
  { value: "single", sessions: 1 },
  { value: "bonus4", sessions: 4 },
  { value: "bonus8", sessions: 8 },
];

function formatPrice(value: number): string {
  return `${value.toLocaleString("es-ES")} €`;
}

function modalityPriceLabel(modality: SportsModality, participants: ParticipantCount): string {
  const rates = NORMAL_PERSONAL_TRAINING_RATES;
  if (modality === "single") return formatPrice(rates.single[participants]);

  const bonus = modality === "bonus4" ? rates.bonus4 : rates.bonus8;
  if (!bonus) return "No disponible";
  return `${formatPrice(bonus.before17[participants])} – ${formatPrice(bonus.after17[participants])}`;
}

export function PersonalTrainingPage() {
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const sport: SportType = searchParams.get("sport") === "tennis" ? "tennis" : "padel";
  const info = SPORT_INFO[sport];
  const Icon = SPORT_ICONS[sport];
  const trainers = getTrainersForSport(sport);
  const client = useCurrentClient();
  const reservations = useSportsReservations();
  const bonuses = useSportsBonuses();
  const membership = useClientMembership(client.id);
  const requiredAddon = addonForSport(sport);
  const hasAccess = membership.addons.includes(requiredAddon);
  const [now, setNow] = useState(() => new Date());

  const [trainerId, setTrainerId] = useState(() => trainers[0]?.id ?? "");
  const [participants, setParticipants] = useState<ParticipantCount>(1);
  const [modality, setModality] = useState<SportsModality>("single");
  const [date, setDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<TrainerSlot | null>(null);
  const [selectedSlotDate, setSelectedSlotDate] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmError, setConfirmError] = useState("");
  const [lastCreated, setLastCreated] = useState<{ reservation: SportsReservation; bonus?: SportsBonus } | null>(
    null
  );

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const trainer = trainers.find((item) => item.id === trainerId) ?? trainers[0];
  const bookableDates = trainer ? getTrainerBookableDates(trainer, sport, reservations, now) : [];
  const effectiveDate = bookableDates.includes(date) ? date : (bookableDates[0] ?? date);
  const slots = trainer ? getTrainerSlots(trainer, sport, effectiveDate, reservations, now) : [];
  const activeSlot =
    selectedSlot && selectedSlotDate === effectiveDate && slots.some((slot) => slot.start === selectedSlot.start)
      ? selectedSlot
      : null;
  const activePrice =
    activeSlot ? getPersonalTrainingPrice(participants, modality, activeSlot.start) : null;

  const myBonuses = useMemo(
    () => bonuses.filter((bonus) => bonus.ownerId === client.id),
    [bonuses, client.id]
  );

  const changeSport = (nextSport: SportType) => {
    const nextTrainers = getTrainersForSport(nextSport);
    setSearchParams({ sport: nextSport });
    setTrainerId(nextTrainers[0]?.id ?? "");
    setDate("");
    setSelectedSlot(null);
    setSelectedSlotDate("");
    setLastCreated(null);
    setConfirmError("");
  };

  const changeTrainer = (nextTrainer: SportsTrainer) => {
    setTrainerId(nextTrainer.id);
    setDate("");
    setSelectedSlot(null);
    setSelectedSlotDate("");
  };

  const changeDate = (nextDate: string) => {
    setDate(nextDate);
    setSelectedSlot(null);
    setSelectedSlotDate("");
  };

  const selectSlot = (slot: TrainerSlot) => {
    setSelectedSlot(slot);
    setSelectedSlotDate(effectiveDate);
    setConfirmError("");
  };

  const confirmReservation = () => {
    if (!trainer || !activeSlot || !activePrice) return;

    const result = createPersonalTrainingReservation(
      {
        sport,
        trainerId: trainer.id,
        participants,
        modality,
        date: effectiveDate,
        start: activeSlot.start,
      },
      client.id,
      trainers,
      new Date()
    );

    if (!result.ok) {
      setConfirmError(result.message);
      notify(result.message, "warning");
      return;
    }

    setConfirmOpen(false);
    setConfirmError("");
    setSelectedSlot(null);
    setSelectedSlotDate("");
    setLastCreated({ reservation: result.reservation, bonus: result.bonus });
    notify(
      result.bonus
        ? `Bono de ${result.bonus.totalSessions} sesiones registrado.`
        : "Entrenamiento confirmado.",
      "success"
    );
  };

  if (!hasAccess) {
    return (
      <div className="space-y-5">
        <BackButton />
        <MembershipRequiredNotice addon={requiredAddon} />
      </div>
    );
  }

  const normalRows = [
    {
      label: "Sesión individual",
      prices: NORMAL_PERSONAL_TRAINING_RATES.single,
      note: "Sin distinción horaria",
    },
    {
      label: "Bono 4 · antes de 17:00",
      prices: NORMAL_PERSONAL_TRAINING_RATES.bonus4.before17,
      note: "4 sesiones",
    },
    {
      label: "Bono 4 · desde 17:00",
      prices: NORMAL_PERSONAL_TRAINING_RATES.bonus4.after17,
      note: "4 sesiones",
    },
    {
      label: "Bono 8 · antes de 17:00",
      prices: NORMAL_PERSONAL_TRAINING_RATES.bonus8?.before17 ?? NORMAL_PERSONAL_TRAINING_RATES.bonus4.before17,
      note: "8 sesiones",
    },
    {
      label: "Bono 8 · desde 17:00",
      prices: NORMAL_PERSONAL_TRAINING_RATES.bonus8?.after17 ?? NORMAL_PERSONAL_TRAINING_RATES.bonus4.after17,
      note: "8 sesiones",
    },
  ];

  return (
    <div className="space-y-5">
      <BackButton />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
            <Icon size={24} className="text-stadio-red" /> Entrenamientos personales
          </h1>
          <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
            Sesiones de {PERSONAL_TRAINING_DURATION} minutos con entrenador para {info.name.toLowerCase()}.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-gray-200 bg-white p-1 dark:border-white/10 dark:bg-white/5">
          {SPORTS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => changeSport(option)}
              aria-pressed={sport === option}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                sport === option
                  ? "bg-stadio-red text-white"
                  : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
              }`}
            >
              {SPORT_INFO[option].name}
            </button>
          ))}
        </div>
      </div>

      {lastCreated && (
        <Card className="border-stadio-green/30 bg-green-50/60 dark:bg-green-950/20">
          <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-stadio-green" />
              <div>
                <p className="text-sm font-bold text-stadio-black dark:text-white">
                  {lastCreated.bonus ? "Bono contratado" : "Entrenamiento registrado"}
                </p>
                <p className="mt-0.5 text-xs text-stadio-gray-dark dark:text-white/60">
                  {lastCreated.reservation.title} · {formatDateShort(lastCreated.reservation.date)} ·{" "}
                  {lastCreated.reservation.start}–{lastCreated.reservation.end}
                </p>
                {lastCreated.bonus && (
                  <p className="mt-1 text-xs font-semibold text-stadio-green">
                    Quedan {getRemainingBonusSessions(lastCreated.bonus)} de {lastCreated.bonus.totalSessions} sesiones.
                  </p>
                )}
              </div>
            </div>
            <Badge variant="success" dot>Confirmada</Badge>
          </CardBody>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-5">
          <Card>
            <CardHeader
              title="CONFIGURA TU ENTRENAMIENTO"
              subtitle="Elige participantes, modalidad y entrenador"
              action={<Dumbbell size={18} className="text-stadio-gray" />}
            />
            <CardBody className="space-y-4">
              <div>
                <p className="mb-2 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">Participantes</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {PARTICIPANT_OPTIONS.map((option) => {
                    const active = participants === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setParticipants(option.value)}
                        aria-pressed={active}
                        className={`rounded-xl border p-3 text-left transition-colors ${
                          active
                            ? "border-stadio-red bg-stadio-red/5 ring-1 ring-stadio-red/20 dark:bg-stadio-red/10"
                            : "border-gray-200 bg-white hover:border-stadio-red/50 dark:border-white/10 dark:bg-white/5"
                        }`}
                      >
                        <span className="block text-sm font-extrabold text-stadio-black dark:text-white">
                          {option.label}
                        </span>
                        <span className="mt-0.5 block text-xs text-stadio-gray dark:text-white/50">
                          {option.description} · {formatPrice(NORMAL_PERSONAL_TRAINING_RATES.single[option.value])}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">Modalidad</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {MODALITY_OPTIONS.map((option) => {
                    const active = modality === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setModality(option.value)}
                        aria-pressed={active}
                        className={`rounded-xl border p-3 text-left transition-colors ${
                          active
                            ? "border-stadio-red bg-stadio-red/5 ring-1 ring-stadio-red/20 dark:bg-stadio-red/10"
                            : "border-gray-200 bg-white hover:border-stadio-red/50 dark:border-white/10 dark:bg-white/5"
                        }`}
                      >
                        <span className="block text-sm font-extrabold text-stadio-black dark:text-white">
                          {MODALITY_LABELS[option.value]}
                        </span>
                        <span className="mt-0.5 block text-xs text-stadio-gray dark:text-white/50">
                          {modalityPriceLabel(option.value, participants)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">Entrenador</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {trainers.map((item) => {
                    const active = item.id === trainer?.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => changeTrainer(item)}
                        aria-pressed={active}
                        className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                          active
                            ? "border-stadio-red bg-stadio-red/5 ring-1 ring-stadio-red/20 dark:bg-stadio-red/10"
                            : "border-gray-200 bg-white hover:border-stadio-red/50 dark:border-white/10 dark:bg-white/5"
                        }`}
                      >
                        <ProfileAvatar
                          kind="employee"
                          id={findEmployeeByName(item.name)?.id}
                          initials={item.initials}
                          size="sm"
                        />
                        <span className="min-w-0">
                          <span className="block text-sm font-bold text-stadio-black dark:text-white">
                            {item.name}
                          </span>
                          <span className="block text-xs text-stadio-gray dark:text-white/50">
                            {item.sports.map((value) => SPORT_INFO[value].name).join(" · ")}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="FECHA Y HORA"
              subtitle="Seleccione disponibiidad de fecha y hora"
              action={<CalendarDays size={18} className="text-stadio-gray" />}
            />
            <CardBody className="space-y-4">
              {bookableDates.length === 0 ? (
                <EmptyState
                  title="Sin disponibilidad"
                  message="Este entrenador no tiene huecos en las próximas 48 horas."
                />
              ) : (
                <>
                  <div className="max-w-sm">
                    <DatePicker
                      value={effectiveDate}
                      onChange={changeDate}
                      min={bookableDates[0]}
                      max={bookableDates[bookableDates.length - 1]}
                      displayFormat="numeric"
                      clearable={false}
                      label="Fecha"
                    />
                  </div>

                  {slots.length === 0 ? (
                    <EmptyState
                      title="Sin horas disponibles"
                      message="Prueba otra fecha o selecciona otro entrenador."
                    />
                  ) : (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                      {slots.map((slot) => {
                        const active = activeSlot?.start === slot.start;
                        return (
                          <button
                            key={slot.start}
                            type="button"
                            onClick={() => selectSlot(slot)}
                            aria-pressed={active}
                            className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                              active
                                ? "border-stadio-red bg-stadio-red text-white"
                                : "border-gray-200 bg-white text-stadio-black hover:border-stadio-red/50 dark:border-white/15 dark:bg-white/5 dark:text-white"
                            }`}
                          >
                            <span className="block text-sm font-extrabold">{slot.start}</span>
                            <span className={`mt-0.5 block text-[11px] font-semibold ${active ? "text-white/80" : "text-stadio-gray"}`}>
                              {slot.end} · {slot.durationMinutes} min
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="TARIFAS DE ENTRENAMIENTO PERSONAL"
              subtitle="Pádel y tenis · sesiones de 60 minutos"
              action={<CreditCard size={18} className="text-stadio-gray" />}
            />
            <CardBody className="space-y-3">
              <div className="grid grid-cols-[1.4fr_repeat(3,minmax(0,1fr))] gap-2 px-3 text-[10px] font-bold uppercase tracking-wide text-stadio-gray">
                <span>Modalidad</span>
                <span className="text-center">1 persona</span>
                <span className="text-center">2 personas</span>
                <span className="text-center">3 personas</span>
              </div>
              <div className="space-y-2">
                {normalRows.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-[1.4fr_repeat(3,minmax(0,1fr))] items-center gap-2 rounded-xl border border-gray-100 px-3 py-2.5 text-xs dark:border-white/10"
                  >
                    <span className="font-semibold text-stadio-black dark:text-white">
                      {row.label}
                      <span className="mt-0.5 block text-[10px] font-normal text-stadio-gray">{row.note}</span>
                    </span>
                    {[1, 2, 3].map((value) => (
                      <span key={value} className="text-center font-bold text-stadio-gray-dark dark:text-white/60">
                        {formatPrice(row.prices[value as ParticipantCount])}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="ENTRENAMIENTOS EN INGLÉS"
              subtitle="Modalidad independiente · tarifas propias"
              action={<Info size={18} className="text-stadio-gray" />}
            />
            <CardBody className="space-y-3">
              <div className="grid grid-cols-[1.4fr_repeat(3,minmax(0,1fr))] gap-2 px-3 text-[10px] font-bold uppercase tracking-wide text-stadio-gray">
                <span>Modalidad</span>
                <span className="text-center">1 persona</span>
                <span className="text-center">2 personas</span>
                <span className="text-center">3 personas</span>
              </div>
              <div className="space-y-2">
                {[
                  { label: "Sesión individual", prices: ENGLISH_PERSONAL_TRAINING_RATES.single },
                  {
                    label: "Bono de 4 sesiones",
                    prices: ENGLISH_PERSONAL_TRAINING_RATES.bonus4.before17,
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-[1.4fr_repeat(3,minmax(0,1fr))] items-center gap-2 rounded-xl border border-gray-100 px-3 py-2.5 text-xs dark:border-white/10"
                  >
                    <span className="font-semibold text-stadio-black dark:text-white">{row.label}</span>
                    {[1, 2, 3].map((value) => (
                      <span key={value} className="text-center font-bold text-stadio-gray-dark dark:text-white/60">
                        {formatPrice(row.prices[value as ParticipantCount])}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-5">
          <Card className="h-fit lg:sticky lg:top-24">
            <CardHeader
              title="TU ENTRENAMIENTO"
              subtitle="Revisa los datos antes de continuar"
              action={<CalendarDays size={18} className="text-stadio-gray" />}
            />
            <CardBody className="space-y-4">
              {activeSlot && activePrice ? (
                <>
                  <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-stadio-gray">Servicio</p>
                    <p className="mt-0.5 text-sm font-extrabold text-stadio-black dark:text-white">
                      {info.name} · Entrenamiento personal
                    </p>
                  </div>
                  <div className="space-y-2.5 text-sm">
                    <SummaryLine icon={Users} label="Participantes" value={getParticipantLabel(participants)} />
                    <SummaryLine icon={Dumbbell} label="Entrenador" value={trainer?.name ?? "—"} />
                    <SummaryLine icon={CreditCard} label="Modalidad" value={MODALITY_LABELS[modality]} />
                    <SummaryLine icon={CalendarDays} label="Fecha" value={formatDateShort(effectiveDate)} />
                    <SummaryLine icon={Clock} label="Horario" value={`${activeSlot.start}–${activeSlot.end}`} />
                    <SummaryLine icon={Clock} label="Duración" value={`${PERSONAL_TRAINING_DURATION} minutos`} />
                    <SummaryLine icon={CreditCard} label="Precio" value={formatPrice(activePrice.price)} />
                  </div>
                  <Button className="w-full" onClick={() => setConfirmOpen(true)}>
                    CONFIRMAR RESERVA <ArrowRight size={16} />
                  </Button>
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-gray-200 p-5 text-center dark:border-white/15">
                  <CalendarDays size={24} className="mx-auto text-stadio-gray" />
                  <p className="mt-2 text-sm font-bold text-stadio-black dark:text-white">
                    Selecciona fecha y hora
                  </p>
                  <p className="mt-1 text-xs text-stadio-gray dark:text-white/50">
                    Elige entrenador, participantes, modalidad y una franja disponible.
                  </p>
                </div>
              )}
            </CardBody>
          </Card>

          {myBonuses.length > 0 && (
            <Card>
              <CardHeader
                title="MIS BONOS"
                subtitle="Sesiones contratadas y restantes"
                action={<Badge variant="neutral">{myBonuses.length}</Badge>}
              />
              <CardBody className="space-y-2">
                {myBonuses.map((bonus) => (
                  <div key={bonus.id} className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-stadio-black dark:text-white">
                          {SPORT_INFO[bonus.sport].name} · {getParticipantLabel(bonus.participants)}
                        </p>
                        <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                          {bonus.trainerName} · {formatPrice(bonus.price)}
                        </p>
                      </div>
                      <Badge variant="success">
                        {getRemainingBonusSessions(bonus)} restantes
                      </Badge>
                    </div>
                    <p className="mt-2 text-[11px] text-stadio-gray dark:text-white/40">
                      {bonus.usedSessions} de {bonus.totalSessions} sesiones utilizadas. Las sesiones
                      restantes se gestionan con recepción.
                    </p>
                  </div>
                ))}
              </CardBody>
            </Card>
          )}
        </div>
      </div>

      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Confirmar entrenamiento">
        {activeSlot && activePrice && trainer && (
          <div className="space-y-4">
            <div className="rounded-xl bg-stadio-gray-light p-4 dark:bg-white/5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-stadio-gray">
                Entrenamiento personal
              </p>
              <p className="text-sm font-extrabold text-stadio-black dark:text-white">
                {info.name} · Entrenamiento personal
              </p>
              <p className="mt-1 text-xs text-stadio-gray-dark dark:text-white/60">
                {formatDateShort(effectiveDate)} · {activeSlot.start}–{activeSlot.end} ·{" "}
                {PERSONAL_TRAINING_DURATION} min
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                <p className="text-stadio-gray">Entrenador</p>
                <p className="mt-0.5 font-bold text-stadio-black dark:text-white">{trainer.name}</p>
              </div>
              <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                <p className="text-stadio-gray">Participantes</p>
                <p className="mt-0.5 font-bold text-stadio-black dark:text-white">
                  {getParticipantLabel(participants)}
                </p>
              </div>
              <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                <p className="text-stadio-gray">Modalidad</p>
                <p className="mt-0.5 font-bold text-stadio-black dark:text-white">
                  {MODALITY_LABELS[modality]}
                </p>
              </div>
              <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                <p className="text-stadio-gray">Precio</p>
                <p className="mt-0.5 font-bold text-stadio-black dark:text-white">
                  {formatPrice(activePrice.price)}
                </p>
              </div>
            </div>

            {modality !== "single" && (
              <p className="rounded-xl border border-blue-100 bg-stadio-blue-bg/60 px-3.5 py-2.5 text-xs text-stadio-gray-dark dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-white/60">
                Bono de {activePrice.sessions} sesiones. La primera sesión queda reservada y podrás consultar
                las restantes en «Mis bonos».
              </p>
            )}

            <p className="rounded-xl border border-blue-100 bg-stadio-blue-bg/60 px-3.5 py-2.5 text-xs text-stadio-gray-dark dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-white/60">
              La reserva se confirmará al instante. El importe se abonará en el centro o se descontará
              del bono.
            </p>

            {confirmError && (
              <div className="rounded-xl border border-red-100 bg-red-50/70 px-3.5 py-2.5 text-xs text-stadio-red dark:border-red-900/40 dark:bg-red-950/20">
                {confirmError}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
                CANCELAR
              </Button>
              <Button onClick={confirmReservation}>CONFIRMAR SOLICITUD</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function SummaryLine({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon size={16} className="mt-0.5 shrink-0 text-stadio-red" />
      <div className="min-w-0">
        <p className="text-[11px] text-stadio-gray">{label}</p>
        <p className="truncate font-bold text-stadio-black dark:text-white">{value}</p>
      </div>
    </div>
  );
}
