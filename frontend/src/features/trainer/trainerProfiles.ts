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

export const TRAINER_PROFILE_ORDER: TrainerProfile[] = [
  'personal',
  'class_instructor',
  'fitness_instructor',
  'sports_monitor',
]
