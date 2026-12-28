import { useCallback, useState } from 'react'
import type { ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { ToastContext } from './useToast'
import type { ToastType } from './useToast'

interface Toast {
  id: number
  message: string
  type: ToastType
}

let toastCounter = 0

const styles: Record<ToastType, { icon: ReactNode; ring: string; text: string }> = {
  success: {
    icon: <CheckCircle2 size={20} className="text-stadio-green" />,
    ring: 'ring-green-500/30',
    text: 'text-stadio-black dark:text-white',
  },
  error: {
    icon: <X size={20} className="text-stadio-red" />,
    ring: 'ring-red-500/30',
    text: 'text-stadio-black dark:text-white',
  },
  warning: {
    icon: <AlertTriangle size={20} className="text-stadio-amber" />,
    ring: 'ring-amber-500/30',
    text: 'text-stadio-black dark:text-white',
  },
  info: {
    icon: <Info size={20} className="text-stadio-blue" />,
    ring: 'ring-blue-500/30',
    text: 'text-stadio-black dark:text-white',
  },
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const notify = useCallback((message: string, type: ToastType = 'success') => {
    const id = ++toastCounter
    setToasts((current) => [...current, { id, message, type }])
    setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id))
    }, 3500)
  }, [])

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div
        className="fixed bottom-6 right-6 z-[100] flex flex-col gap-2"
        role="status"
        aria-live="polite"
      >
        {toasts.map((toast) => {
          const style = styles[toast.type]
          return (
            <div
              key={toast.id}
              className="flex max-w-xs animate-[slidein_.25s_ease] items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-lg ring-1 ring-black/5 dark:bg-stadio-black/95 dark:ring-white/10"
            >
              {style.icon}
              <span className={`text-sm font-medium ${style.text}`}>{toast.message}</span>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
