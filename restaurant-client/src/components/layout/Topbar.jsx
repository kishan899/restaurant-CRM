import { Menu, LogOut, Power } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useEffect, useState } from 'react'
import { getMyRestaurant, setOrderAvailability } from '../../api/restaurant.api'

export default function Topbar({ onToggle }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [restaurant, setRestaurant] = useState(null)
  const [availabilitySaving, setAvailabilitySaving] = useState(false)

  useEffect(() => {
    getMyRestaurant().then(({ data }) => setRestaurant(data.data.restaurant)).catch(() => {})
  }, [])

  const toggleAvailability = async () => {
    if (!restaurant || availabilitySaving) return
    const nextAvailability = !restaurant.isAcceptingOrders
    setAvailabilitySaving(true)
    try {
      const { data } = await setOrderAvailability(nextAvailability)
      setRestaurant(data.data.restaurant)
      toast.success(nextAvailability ? 'Your restaurant is online and accepting orders.' : 'Your restaurant is offline.')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update order availability.')
    } finally {
      setAvailabilitySaving(false)
    }
  }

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
        {restaurant && <button
          type="button"
          onClick={toggleAvailability}
          disabled={availabilitySaving || (!restaurant.isAcceptingOrders && restaurant.status !== 'approved')}
          aria-pressed={restaurant.isAcceptingOrders}
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-bold transition disabled:opacity-60 sm:px-3 sm:text-xs"
          style={restaurant.isAcceptingOrders
            ? { color: '#087443', backgroundColor: '#e8f7ef' }
            : { color: '#697386', backgroundColor: '#f1f3f5' }}
          title={restaurant.isAcceptingOrders ? 'Go offline and pause new orders' : 'Go online and accept new orders'}
        ><Power size={13} />{availabilitySaving ? 'Saving…' : restaurant.isAcceptingOrders ? 'Online' : 'Offline'}</button>}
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
