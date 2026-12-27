export type Role = "client" | "trainer" | "admin" | "reception" | "maintenance";

/**
 * Perfil del personal docente dentro del portal de entrenador.
 * Un empleado puede tener más de un perfil; el portal muestra el activo.
 */
export type TrainerProfile =
  | "personal"
  | "class_instructor"
  | "fitness_instructor"
  | "sports_monitor";

export type EmployeeRole =
  | "personal"
  | "class_instructor"
  | "fitness_instructor"
  | "sports_monitor"
  | "reception"
  | "maintenance";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
  initials: string;
  color?: string;
}

export type MembershipStatus = "active" | "inactive";

export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  initials: string;
  color?: string;
  goal: string;
  routine: string;
  frequency: string;
  sex: "Hombre" | "Mujer";
  birthDate: string;
  weight: number;
  targetWeight: number;
  lastWorkout: string;
  progress: number;
  status: MembershipStatus;
  joined: string;
}

export interface ExerciseSet {
  id: string;
  weight: string;
  reps: string;
  rest: string;
  rir: string;
  rpe: string;
}

export interface Exercise {
  id: string;
  name: string;
  muscle: string;
  description?: string;
  /** Instrucciones completas de ejecución. */
  instructions?: string;
  /** Equipamiento necesario, separado por comas. */
  equipment?: string;
  /** URL del GIF demostrativo del ejercicio. */
  image?: string;
}

export type ExerciseDifficulty = "beginner" | "intermediate" | "advanced";

/** Ejercicio del catálogo local unificado (free-exercise-db + ExerciseDB). */
export interface CatalogExercise {
  id: string;
  name: string;
  aliases?: string[];
  bodyPart: string;
  target: string;
  secondaryMuscles?: string[];
  equipment: string;
  /** Todos los equipamientos originales cuando hay más de uno. */
  equipments?: string[];
  muscleGroup?: string;
  difficulty: ExerciseDifficulty;
  compound?: boolean;
  unilateral?: boolean;
  shortDescription?: string;
  instructions?: string;
  steps?: string[];
  formCues?: string[];
  commonMistakes?: string[];
  breathing?: string;
  /** Ruta local del GIF demostrativo, por ejemplo `/exercises/gifs/<id>.gif`. */
  gif?: string;
}

export interface RoutineExercise {
  id: string;
  exerciseId: string;
  name: string;
  muscle: string;
  notes?: string;
  sets: ExerciseSet[];
}

export interface Workout {
  id: string;
  name: string;
  goal: string;
  frequency: string;
  exercises: RoutineExercise[];
  trainerId?: string;
}

export interface RoutineAssignment {
  id: string;
  clientId: string;
  routineId: string;
  routineName: string;
  date: string;
  /** Indica si la sesión planificada se ha completado. */
  completed?: boolean;
}

/** Relación cliente ↔ entrenador personal (servicio contratado y asignado). */
export interface PersonalTrainerInfo {
  requested: boolean;
  trainerId?: string;
  since?: string;
}

export type PersonalTrainingServiceType = "personal_training" | "checkup";

export type PersonalTrainingSessionStatus = "pending" | "confirmed" | "rejected";

/** Sesión solicitada o reservada con un entrenador personal o de check-up. */
export interface PersonalTrainingSession {
  id: string;
  clientId: string;
  trainerId: string;
  trainerName: string;
  serviceType: PersonalTrainingServiceType;
  date: string;
  start: string;
  end: string;
  durationMinutes: number;
  createdAt: string;
  status: PersonalTrainingSessionStatus;
  rejectionReason?: string;
  respondedAt?: string;
}

/** Actividad de la agenda del entrenador (equivalente a ActividadEntrenador). */
export interface ScheduleEntry {
  id: string;
  /** Empleado al que pertenece la actividad. */
  employeeId?: string;
  date: string;
  start: string;
  end: string;
  title: string;
  room: string;
}

export interface GymClass {
  id: string;
  name: string;
  day: string;
  date: string;
  time: string;
  duration: string;
  trainer: string;
  room: string;
  capacity: number;
  booked: number;
  description: string;
  materials?: string[];
}

export interface ClassType {
  id: string;
  name: string;
  description: string;
  /** Valores predeterminados reutilizados al crear sesiones. */
  category?: string;
  defaultDuration?: string;
  defaultCapacity?: number;
  materials?: string[];
  active?: boolean;
}

export interface ClassSession {
  id: string;
  classTypeId: string;
  date: string;
  time: string;
  duration: string;
  trainer: string;
  room: string;
  capacity: number;
  materials?: string[];
  booked: number;
  seriesId?: string;
}

export interface Booking {
  id: string;
  classId: string;
  className: string;
  day: string;
  date: string;
  time: string;
  trainer: string;
  month: string;
  status: "confirmed" | "past" | "cancelled";
}

/* ------------------------------------------------------------------ */
/* Deportes: clases de pádel/tenis y entrenamientos personales         */
/* ------------------------------------------------------------------ */

export type SportType = "padel" | "tennis";

export interface SportClassTemplate {
  id: string;
  sport: SportType;
  category: string;
  level: string;
  /** 0 = lunes … 5 = sábado. */
  day: number;
  start: string;
  end: string;
  durationMinutes: number;
  court: string;
  /** Empleado que imparte la sesión como monitor deportivo. */
  monitorId?: string;
  /** null = sin límite; undefined = pendiente de configurar. */
  capacity?: number | null;
  /** undefined = precio pendiente de configurar. */
  price?: number;
}

export interface SportSession {
  id: string;
  templateId: string;
  sport: SportType;
  category: string;
  level: string;
  date: string;
  start: string;
  end: string;
  durationMinutes: number;
  court: string;
  monitorId?: string;
  capacity?: number | null;
  price?: number;
  seriesId?: string;
}

export type SportsServiceType = "group_class" | "personal_training";
export type SportsPaymentStatus = "pending_payment" | "paid" | "pending_confirmation";
export type SportsModality = "single" | "bonus4" | "bonus8";

export interface SportsReservation {
  id: string;
  ownerId: string;
  serviceType: SportsServiceType;
  sport: SportType;
  title: string;
  date: string;
  start: string;
  end: string;
  durationMinutes: number;
  category?: string;
  level?: string;
  court?: string;
  trainerId?: string;
  trainerName?: string;
  participants?: 1 | 2 | 3;
  bonusId?: string;
  sessionCount?: number;
  price?: number;
  paymentStatus: SportsPaymentStatus;
  createdAt: string;
  sessionId?: string;
  /** Datos de la sesión original cuando la reserva se ha reubicado. */
  relocatedFrom?: {
    sessionId: string;
    title: string;
    date: string;
    start: string;
    end: string;
    court?: string;
  };
}

export interface SportsBonus {
  id: string;
  ownerId: string;
  sport: SportType;
  participants: 1 | 2 | 3;
  trainerId: string;
  trainerName: string;
  totalSessions: number;
  usedSessions: number;
  price: number;
  purchasedAt: string;
}

export interface SportsTrainer {
  id: string;
  name: string;
  sports: SportType[];
  initials: string;
  color: string;
  availability: { day: number; start: string; end: string }[];
}

/* ------------------------------------------------------------------ */
/* Reservas de instalaciones (pádel, tenis, piscina y parque infantil) */
/* ------------------------------------------------------------------ */

export type FacilityType = "padel" | "tennis" | "pool" | "playground";

export type FacilityResourceKind = "cubierta" | "exterior" | "lenta" | "normal";

export interface FacilityResource {
  id: string;
  name: string;
  kind?: FacilityResourceKind;
}

/** Duración reservable y precio asociado. */
export interface FacilityDurationOption {
  minutes: number;
  price: number;
}

/** Configuración reutilizable de una instalación reservable. */
export interface FacilityDefinition {
  id: FacilityType;
  name: string;
  description: string;
  /** Hora de apertura en formato HH:MM (hora local del gimnasio). */
  openTime: string;
  /**
   * Primer inicio de reserva, si difiere de la apertura.
   * Permite ajustar el anclaje de los intervalos.
   */
  firstSlotTime?: string;
  /**
   * Último inicio de reserva, si la instalación lo fija explícitamente.
   * Debe terminar antes del cierre.
   */
  lastSlotTime?: string;
  /** Hora de cierre en formato HH:MM. */
  closeTime: string;
  slotMinutes: number;
  /** Duraciones y precios alternativos. Si no existe, se usa `slotMinutes`. */
  durationOptions?: FacilityDurationOption[];
  /** Aforo por recurso e intervalo. */
  capacityPerSlot: number;
  resources: FacilityResource[];
  /** Solo se muestra si existe un precio real configurado. */
  price?: number;
}

/** En STADIO la reserva se paga en el momento de confirmarla. */
export type ReservationPaymentStatus = "paid";

export type FacilityReservationStatus = "confirmed" | "cancelled";

/**
 * Reserva de instalación.
 *
 * `paymentStatus` es independiente del estado temporal (activa/finalizada),
 * que se calcula a partir de la fecha y hora de fin.
 */
export interface FacilityReservation {
  id: string;
  /** Identificador del cliente propietario (nunca el nombre). */
  ownerId: string;
  facilityType: FacilityType;
  resourceId: string;
  resourceName: string;
  /** Día natural en formato YYYY-MM-DD (hora local). */
  date: string;
  /** Hora local de inicio en formato HH:MM. */
  start: string;
  /** Hora local de fin en formato HH:MM. */
  end: string;
  durationMinutes: number;
  paymentStatus: ReservationPaymentStatus;
  /** Estado de gestión de la reserva; las reservas antiguas sin campo se consideran confirmadas. */
  status?: FacilityReservationStatus;
  createdAt: string;
  price?: number;
}

export interface AIInsight {
  id: string;
  title: string;
  description: string;
  data: string;
  recommendation: string;
  type: "positive" | "warning" | "info";
}

export interface VacationPeriod {
  id: string;
  start: string;
  end: string;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  phone: string;
  sex: "Hombre" | "Mujer";
  birthDate: string;
  address: string;
  city: string;
  postalCode: string;
  roles: EmployeeRole[];
  schedule: string;
  /** Disponibilidad declarada del entrenador (RF-19). */
  availability?: string;
  status: "Activo" | "Inactivo";
  classIds: string[];
  /** Deportes que imparte como monitor deportivo (pádel/tenis). */
  sports?: SportType[];
  initials: string;
  color?: string;
  vacations: VacationPeriod[];
}

export type EquipmentStatus =
  | "Disponible"
  | "Mantenimiento"
  | "Fuera de servicio"
  | "No disponible";

export interface Equipment {
  id: string;
  name: string;
  type: string;
  location: string;
  status: EquipmentStatus;
  lastMaintenance: string;
  nextMaintenance?: string;
  description?: string;
  observations?: string;
}

export type FacilitySpaceCategory = string;

export interface FacilitySpace {
  id: string;
  name: string;
  category: FacilitySpaceCategory;
  capacity?: number;
  status: "Disponible" | "Mantenimiento" | "Fuera de servicio" | "No disponible";
  covered?: boolean;
  features?: string[];
  description?: string;
}

export type MaintenanceStatus = "Pendiente" | "En proceso" | "Completado";
export type MaintenanceKind = "Preventivo" | "Correctivo";
export type MaintenanceResourceType = "Equipamiento" | "Espacio";

export interface MaintenanceRecord {
  id: string;
  resourceId: string;
  resourceName: string;
  resourceType: MaintenanceResourceType;
  kind: MaintenanceKind;
  description: string;
  date: string;
  nextReview?: string;
  responsible?: string;
  status: MaintenanceStatus;
  observations?: string;
  incidentId?: string;
}

export interface FacilityRoom {
  id: string;
  name: string;
  capacity: number;
  status: "Disponible" | "No disponible";
}

export type IncidentSeverity = "Baja" | "Media" | "Alta" | "Crítica";

export type IncidentArea =
  | "sala"
  | "padel"
  | "tenis"
  | "clases"
  | "instalaciones"
  | "general";

export interface Incident {
  id: string;
  title: string;
  description: string;
  location: string;
  status: "Abierta" | "En proceso" | "Resuelta";
  date: string;
  severity: IncidentSeverity;
  /** Área responsable de resolver la incidencia. */
  area?: IncidentArea;
  /** La incidencia impide o limita el uso normal de una zona o equipo. */
  serviceImpact?: boolean;
  /** Debe comunicarse a los clientes porque afecta a su experiencia. */
  notifyClients?: boolean;
  responsible?: string;
  safety?: boolean;
  resolvedAt?: string;
}
