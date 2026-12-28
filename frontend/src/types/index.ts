export type Role = 'client' | 'trainer' | 'admin' | 'reception' | 'maintenance'

export type TrainerProfile =
  | 'personal'
  | 'class_instructor'
  | 'fitness_instructor'
  | 'sports_monitor'

export type EmployeeRole = TrainerProfile | 'reception' | 'maintenance'
