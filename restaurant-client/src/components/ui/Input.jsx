export default function Input({ label, error, className = '', ...props }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label className="text-xs font-semibold" style={{ color: 'var(--color-text-2)' }}>
          {label}
        </label>
      )}
      <input
        className="w-full px-3 py-2 rounded-lg text-sm outline-none transition-all duration-150"
        style={{
          backgroundColor: 'var(--color-surface)',
          border: `1px solid ${error ? 'var(--color-danger)' : 'var(--color-border-2)'}`,
          color: 'var(--color-text)',
          boxShadow: 'var(--shadow-sm)',
        }}
        onFocus={e => { e.target.style.borderColor = error ? 'var(--color-danger)' : 'var(--color-primary)'; e.target.style.boxShadow = '0 0 0 3px rgba(249,115,22,0.1)' }}
        onBlur={e =>  { e.target.style.borderColor = error ? 'var(--color-danger)' : 'var(--color-border-2)'; e.target.style.boxShadow = 'var(--shadow-sm)' }}
        {...props}
      />
      {error && <p className="text-xs" style={{ color: 'var(--color-danger)' }}>{error}</p>}
    </div>
  )
}
