import type { ReactNode } from 'react'
import { ThemeToggle } from './ThemeToggle'

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-stadio-gray-light text-stadio-black dark:bg-stadio-black dark:text-white">
      <header className="sticky top-0 z-10 border-b border-gray-200/80 bg-white/90 backdrop-blur dark:border-white/10 dark:bg-stadio-black/90">
        <div className="mx-auto flex min-h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="Logo de STADIO" className="h-9 w-auto" />
            <div className="leading-tight">
              <span className="block text-lg font-black tracking-tight text-stadio-black dark:text-white">
                STADIO
              </span>
              <span className="hidden text-[11px] font-semibold uppercase tracking-wider text-stadio-gray sm:block">
                Gestión de gimnasio
              </span>
            </div>
          </div>

          <nav aria-label="Navegación principal" className="flex items-center gap-2 sm:gap-3">
            <span className="hidden rounded-full bg-stadio-gray-light px-3 py-1 text-xs font-semibold text-stadio-gray-dark dark:bg-white/10 dark:text-white/70 md:inline">
              Fundación técnica
            </span>
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>

      <footer className="mx-auto w-full max-w-6xl px-4 pb-8 text-xs text-stadio-gray sm:px-6 lg:px-8">
        STADIO · Gestión integral de gimnasio
      </footer>
    </div>
  )
}
