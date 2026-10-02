export default function Spinner({ size = 'md', className = '' }) {
  const sizes = { sm: 'w-4 h-4', md: 'w-7 h-7', lg: 'w-10 h-10' }
  return (
    <div
      className={`${sizes[size]} ${className} rounded-full border-2 animate-spin`}
      style={{ borderColor: 'var(--color-border-2)', borderTopColor: 'var(--color-primary)' }}
    />
  )
}
