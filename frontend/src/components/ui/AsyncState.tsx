import { AlertTriangle, Inbox, Loader2, RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from './Button'

export function LoadingState({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 py-10 text-stadio-gray dark:text-white/50"
    >
      <Loader2 size={26} className="animate-spin text-stadio-red" aria-hidden />
      <p className="text-sm font-semibold">{label}</p>
    </div>
  )
}

export function ErrorState({
  message = 'No se pudo cargar la información',
  onRetry,
}: {
  message?: string
  onRetry?: () => void
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3 py-10 text-center"
    >
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-red-100 text-stadio-red dark:bg-red-950/50 dark:text-red-300">
        <AlertTriangle size={24} aria-hidden />
      </span>
      <p className="max-w-md text-sm font-semibold text-stadio-black dark:text-white">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RefreshCw size={15} aria-hidden /> Reintentar
        </Button>
      )}
    </div>
  )
}

export function EmptyState({
  message = 'Sin datos todavía',
  children,
}: {
  message?: string
  children?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
      <Inbox size={28} className="text-stadio-gray dark:text-white/30" aria-hidden />
      <p className="text-sm text-stadio-gray dark:text-white/50">{message}</p>
      {children}
    </div>
  )
}
