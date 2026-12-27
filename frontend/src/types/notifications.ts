export type NotificationType = 'info' | 'warning' | 'success' | 'error'

export interface AppNotification {
  id: string
  title: string
  description: string
  detail: string
  type: NotificationType
  typeLabel?: string
  time: string
  read: boolean
}
