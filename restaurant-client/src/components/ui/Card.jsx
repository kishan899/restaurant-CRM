export default function Card({ children, className = '', ...props }) {
  return (
    <div
      className={`rounded-xl border ${className}`}
      style={{
        backgroundColor: 'var(--color-surface)',
        borderColor: 'var(--color-border)',
        boxShadow: 'var(--shadow-sm)',
      }}
      {...props}
    >
      {children}
    </div>
  )
}
