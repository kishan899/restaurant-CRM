import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMyRestaurant } from '../../api/restaurant.api'
import { getCategories } from '../../api/category.api'
import { getMenuItems } from '../../api/menu.api'
import StatusBanner from '../../components/restaurant/StatusBanner'
import Card from '../../components/ui/Card'
import Spinner from '../../components/ui/Spinner'
import { Store, FolderKanban, UtensilsCrossed, ArrowRight } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

export default function DashboardHome() {
  const { user } = useAuth()
  const [restaurant, setRestaurant] = useState(null)
  const [stats, setStats]           = useState({ categories: 0, items: 0 })
  const [loading, setLoading]       = useState(true)

  useEffect(() => {
    Promise.all([getMyRestaurant(), getCategories(), getMenuItems()])
      .then(([r, cats, items]) => {
        setRestaurant(r.data.data.restaurant)
        const countCats = (nodes) => nodes.reduce((a, n) => a + 1 + countCats(n.children || []), 0)
        setStats({ categories: countCats(cats.data.data.categories), items: items.data.count })
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>
  )

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>
          Good to see you, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--color-muted)' }}>
          Here's an overview of your restaurant dashboard.
        </p>
      </div>

      {/* Status banner */}
      {restaurant && <StatusBanner status={restaurant.status} reason={restaurant.rejectionReason} />}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Status', value: restaurant?.status || '—', icon: Store, color: 'var(--color-primary)', bg: 'var(--color-primary-bg)' },
          { label: 'Categories', value: stats.categories, icon: FolderKanban, color: 'var(--color-success)', bg: 'var(--color-success-bg)' },
          { label: 'Menu Items', value: stats.items, icon: UtensilsCrossed, color: '#7c3aed', bg: '#f5f3ff' },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <Card key={label} className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: bg }}>
                <Icon size={18} style={{ color }} />
              </div>
              <div>
                <p className="text-xs font-medium" style={{ color: 'var(--color-muted)' }}>{label}</p>
                <p className="text-xl font-bold capitalize mt-0.5" style={{ color: 'var(--color-text)' }}>{value}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Quick actions */}
      <div>
        <p className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: 'var(--color-muted)' }}>Quick Actions</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { to: '/dashboard/restaurant',      icon: Store,         label: 'Edit Restaurant Profile', desc: 'Update name, address, hours & images' },
            { to: '/dashboard/menu/categories', icon: FolderKanban,  label: 'Manage Categories',       desc: 'Create & organise food categories' },
          ].map(({ to, icon: Icon, label, desc }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-3 p-4 rounded-xl border transition-all duration-150 hover:border-orange-200 hover:shadow-sm group"
              style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
            >
              <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--color-primary-bg)' }}>
                <Icon size={16} style={{ color: 'var(--color-primary)' }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>{label}</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--color-muted)' }}>{desc}</p>
              </div>
              <ArrowRight size={14} style={{ color: 'var(--color-muted-2)' }} className="shrink-0 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
