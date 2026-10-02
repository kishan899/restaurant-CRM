const variants = {
  success: { bg: 'var(--color-success-bg)', color: 'var(--color-success)', border: '#bbf7d0' },
  danger:  { bg: 'var(--color-danger-bg)',  color: 'var(--color-danger)',  border: '#fca5a5' },
  warning: { bg: 'var(--color-warning-bg)', color: 'var(--color-warning)', border: '#fde68a' },
  amber:   { bg: '#fff7ed',                 color: 'var(--color-primary)', border: '#fed7aa' },
  muted:   { bg: 'var(--color-surface-2)',  color: 'var(--color-muted)',   border: 'var(--color-border)' },
}

export default function Badge({ children, variant = 'muted', className = '' }) {
  const s = variants[variant] || variants.muted
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold border ${className}`}
      style={{ backgroundColor: s.bg, color: s.color, borderColor: s.border }}
    >
      {children}
    </span>
  )
}
