import type { HTMLAttributes, ReactNode } from 'react'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  className?: string
}

export function Card({ children, className = '', ...rest }: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-white/10 dark:bg-stadio-gray-dark/40 ${className}`}
      {...rest}
    >
      {children}
    </div>
  )
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 pb-1 pt-5">
      <div>
        <h2 className="text-sm font-bold text-stadio-black dark:text-white">{title}</h2>
        {subtitle && (
          <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  )
}

export function CardBody({ children, className = '', ...rest }: CardProps) {
  return (
    <div className={`p-5 ${className}`} {...rest}>
      {children}
    </div>
  )
}
