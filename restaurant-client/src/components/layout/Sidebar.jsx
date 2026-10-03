import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Store, FolderKanban, QrCode, ShoppingBag, SwatchBook } from 'lucide-react'

const links = [
  { to: '/dashboard',                  icon: LayoutDashboard, label: 'Overview' },
  { to: '/dashboard/restaurant',       icon: Store,           label: 'My Restaurant' },
  { to: '/dashboard/menu/categories',  icon: FolderKanban,    label: 'Menu & Categories' },
  { to: '/dashboard/tables',           icon: QrCode,          label: 'QR Management' },
  { to: '/dashboard/orders',           icon: ShoppingBag,     label: 'Orders' },
  { to: '/dashboard/menu-appearance',  icon: SwatchBook,      label: 'Menu appearance' },
]

export default function Sidebar({ collapsed }) {
  return (
    <aside
      className="owner-sidebar hidden lg:flex flex-col shrink-0 transition-all duration-300 border-r"
      style={{
        width: collapsed ? '64px' : '232px',
        backgroundColor: 'var(--color-surface)',
        borderColor: 'var(--color-border)',
      }}
    >
      {/* Logo */}
      <div
        className="flex items-center gap-2.5 px-4 h-14 border-b shrink-0"
        style={{ borderColor: 'var(--color-border)' }}
      >
        <img src="/DineDesk.png" alt="DineDesk" className="w-8 h-8 rounded-lg object-cover shrink-0" />
        {!collapsed && (
          <div className="min-w-0">
            <p className="text-sm font-bold leading-tight truncate" style={{ color: 'var(--color-text)' }}>DineDesk</p>
            <p className="text-xs" style={{ color: 'var(--color-muted)' }}>Owner Portal</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex flex-col gap-0.5 p-2 flex-1 pt-3">
        {!collapsed && (
          <p className="text-xs font-semibold uppercase tracking-wider px-2 mb-1" style={{ color: 'var(--color-muted-2)' }}>Menu</p>
        )}
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/dashboard'}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm transition-all duration-150 ${
                isActive ? 'font-semibold' : 'font-medium'
              }`
            }
            style={({ isActive }) => ({
              backgroundColor: isActive ? 'var(--color-primary-bg)' : 'transparent',
              color: isActive ? 'var(--color-primary)' : 'var(--color-muted)',
            })}
          >
            <Icon size={16} strokeWidth={2} className="shrink-0" />
            {!collapsed && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      {!collapsed && (
        <div className="px-4 py-3 border-t" style={{ borderColor: 'var(--color-border)' }}>
          <p className="text-xs" style={{ color: 'var(--color-muted-2)' }}>v1.0.0</p>
        </div>
      )}
    </aside>
  )
}

Sidebar.MobileNav = function MobileNav() {
  return <nav className="owner-mobile-nav" aria-label="Main navigation">
    {links.map(({ to, icon: Icon, label }) => (
      <NavLink key={to} to={to} end={to === '/dashboard'} title={label} aria-label={label} className={({ isActive }) => `owner-mobile-link${isActive ? ' is-active' : ''}`}>
        <Icon size={19} strokeWidth={2} />
        <span>{({ 'Menu & Categories': 'Menu', 'QR Management': 'Tables', 'Menu appearance': 'Themes' })[label] || label}</span>
      </NavLink>
    ))}
  </nav>
}
