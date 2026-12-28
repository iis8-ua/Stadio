import type { LucideIcon } from 'lucide-react'

export function ProfileInfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon
  label: string
  value?: string | null
}) {
  return (
    <div className="flex items-start gap-3 text-sm">
      <Icon size={16} className="mt-0.5 shrink-0 text-stadio-red" />
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">{label}</p>
        <p className="break-words text-stadio-gray-dark dark:text-white/70">
          {value || 'No disponible'}
        </p>
      </div>
    </div>
  )
}
