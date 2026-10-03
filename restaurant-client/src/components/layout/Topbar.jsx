import { Menu, LogOut } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'

export default function Topbar({ onToggle }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    toast.success('Logged out')
    navigate('/login')
  }

  return (
    <header
      className="flex items-center justify-between px-3 sm:px-5 h-14 border-b shrink-0"
      style={{
        backgroundColor: 'var(--color-surface)',
        borderColor: 'var(--color-border)',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      <button
        onClick={onToggle}
        className="hidden lg:block p-1.5 rounded-lg transition-colors hover:bg-slate-100"
        style={{ color: 'var(--color-muted)' }}
      >
        <Menu size={18} />
      </button>

      <div className="flex items-center gap-2">
        {/* Avatar */}
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white"
          style={{ backgroundColor: 'var(--color-primary)' }}
        >
          {user?.name?.[0]?.toUpperCase()}
        </div>
        <span className="text-sm font-medium hidden sm:block" style={{ color: 'var(--color-text-2)' }}>
          {user?.name}
        </span>
        <div className="w-px h-5 mx-1" style={{ backgroundColor: 'var(--color-border-2)' }} />
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors hover:bg-red-50"
          style={{ color: 'var(--color-muted)' }}
          onMouseEnter={e => { e.currentTarget.style.color = 'var(--color-danger)' }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--color-muted)' }}
        >
          <LogOut size={14} /> Logout
        </button>
      </div>
    </header>
  )
}
