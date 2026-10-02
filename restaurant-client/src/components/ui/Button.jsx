import Spinner from './Spinner'

const variants = {
  primary:   { background: 'var(--color-primary)',   color: '#fff',                      border: 'none' },
  secondary: { background: 'var(--color-surface)',   color: 'var(--color-text-2)',        border: '1px solid var(--color-border-2)' },
  danger:    { background: 'var(--color-danger-bg)', color: 'var(--color-danger)',        border: '1px solid #fca5a5' },
  ghost:     { background: 'transparent',            color: 'var(--color-muted)',         border: 'none' },
}

export default function Button({ children, variant = 'primary', loading = false, className = '', size = 'md', ...props }) {
  const sizes = { sm: 'px-3 py-1.5 text-xs', md: 'px-4 py-2 text-sm', lg: 'px-6 py-2.5 text-sm' }
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${sizes[size]} ${className}`}
      style={{ ...variants[variant], boxShadow: variant === 'primary' ? '0 1px 2px rgba(249,115,22,0.3)' : 'var(--shadow-sm)' }}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <Spinner size="sm" />}
      {children}
    </button>
  )
}
