import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'ghost'
  size?: 'sm' | 'md'
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-semibold rounded-lg transition-all duration-150 ' +
    'disabled:opacity-40 disabled:cursor-not-allowed ' +
    'enabled:hover:scale-[1.02] enabled:active:scale-95 ' +
    'focus:outline-none focus:ring-2 focus:ring-gold/40'
  const sizeCls = size === 'sm' ? 'text-xs px-3 py-1.5' : 'text-sm px-4 py-2'
  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary: 'bg-gold text-slate-950 hover:bg-gold-dark shadow-lg shadow-gold/20',
    secondary: 'bg-surface-hover text-fg border border-border-strong hover:bg-border',
    danger: 'bg-rose-600/90 text-white hover:bg-rose-600',
    success: 'bg-emerald-600/90 text-white hover:bg-emerald-600',
    ghost: 'text-fg-muted hover:text-fg hover:bg-surface-hover',
  }
  return (
    <button className={`${base} ${sizeCls} ${variants[variant]} ${className}`} {...props} />
  )
}

type BadgeTone = 'gold' | 'green' | 'red' | 'blue' | 'gray'

export function Badge({
  tone = 'gray',
  className = '',
  children,
}: {
  tone?: BadgeTone
  className?: string
  children: ReactNode
}) {
  const tones: Record<BadgeTone, string> = {
    gold: 'bg-gold/15 text-gold border-gold/30',
    green: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    red: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    blue: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    gray: 'bg-surface-hover text-fg-muted border-border-strong',
  }
  return (
    <span
      className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full border ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  )
}

type TournamentStatus = 'setup' | 'swiss' | 'topcut' | 'finished'

export function TournamentStatusBadge({
  status,
  className = '',
}: {
  status: TournamentStatus
  className?: string
}) {
  const map: Record<TournamentStatus, { tone: BadgeTone; label: string }> = {
    setup: { tone: 'gray', label: 'Registro' },
    swiss: { tone: 'blue', label: 'Suizo' },
    topcut: { tone: 'gold', label: 'Top Cut' },
    finished: { tone: 'green', label: 'Finalizado' },
  }
  const { tone, label } = map[status]
  return (
    <Badge tone={tone} className={className}>
      {label}
    </Badge>
  )
}