import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'

export function Field({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <label className="block">
      {label && (
        <span className="mb-1.5 block text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
          {label}
        </span>
      )}
      {children}
    </label>
  )
}

const inputBase =
  'w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-stadio-black placeholder:text-stadio-gray focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-500/40 dark:border-white/15 dark:bg-white/5 dark:text-white'

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputBase} ${props.className ?? ''}`} />
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props} className={`${inputBase} ${props.className ?? ''}`}>
      {props.children}
    </select>
  )
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${inputBase} ${props.className ?? ''}`} />
}
