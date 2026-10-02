import { CheckCircle2, Clock, XCircle } from 'lucide-react'

const config = {
  approved: {
    icon: CheckCircle2,
    bg: 'var(--color-success-bg)',
    border: '#bbf7d0',
    color: 'var(--color-success)',
    title: 'Restaurant Approved',
    desc: 'Your restaurant is live and visible to customers.',
  },
  pending: {
    icon: Clock,
    bg: 'var(--color-warning-bg)',
    border: '#fde68a',
    color: 'var(--color-warning)',
    title: 'Pending Approval',
    desc: 'Your restaurant is under review. You can still set up your profile and menu.',
  },
  rejected: {
    icon: XCircle,
    bg: 'var(--color-danger-bg)',
    border: '#fca5a5',
    color: 'var(--color-danger)',
    title: 'Application Rejected',
    desc: null,
  },
}

export default function StatusBanner({ status, reason }) {
  const c = config[status] || config.pending
  const Icon = c.icon
  return (
    <div
      className="flex items-start gap-3 p-4 rounded-xl border"
      style={{ backgroundColor: c.bg, borderColor: c.border }}
    >
      <Icon size={18} style={{ color: c.color }} className="shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-semibold" style={{ color: c.color }}>{c.title}</p>
        <p className="text-xs mt-0.5" style={{ color: 'var(--color-muted)' }}>
          {c.desc || reason || 'Please contact support for more information.'}
        </p>
      </div>
    </div>
  )
}
