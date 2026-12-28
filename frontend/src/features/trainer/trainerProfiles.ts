import type { TrainerProfile } from '../../types'

export const TRAINER_PROFILE_LABELS: Record<TrainerProfile, string> = {
  personal: 'Entrenador personal',
  class_instructor: 'Instructor de clases',
  fitness_instructor: 'Instructor de fitness',
  sports_monitor: 'Monitor deportivo',
}

export const TRAINER_PROFILE_SHORT_LABELS: Record<TrainerProfile, string> = {
  personal: 'Personal',
  class_instructor: 'Clases',
  fitness_instructor: 'Sala',
  sports_monitor: 'Deportes',
}

export const TRAINER_PROFILE_DESCRIPTIONS: Record<TrainerProfile, string> = {
  personal: 'Clientes, rutinas y seguimiento personalizado.',
  class_instructor: 'Clases colectivas, materiales y ocupación.',
  fitness_instructor: 'Sala, equipamiento e incidencias.',
  sports_monitor: 'Reservas de pádel y tenis.',
}

export const TRAINER_PROFILE_ORDER: TrainerProfile[] = [
  'personal',
  'class_instructor',
  'fitness_instructor',
  'sports_monitor',
]
