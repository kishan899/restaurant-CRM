import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, CircleDollarSign, ClipboardList, Clock3, RefreshCw, ShoppingBasket, Store, TrendingUp, UtensilsCrossed } from 'lucide-react'
import { getMyRestaurant } from '../../api/restaurant.api'
import { getCategories } from '../../api/category.api'
import { getMenuItems } from '../../api/menu.api'
import { getOrderAnalytics } from '../../api/order.api'
import StatusBanner from '../../components/restaurant/StatusBanner'
import Card from '../../components/ui/Card'
import Spinner from '../../components/ui/Spinner'
import { useAuth } from '../../context/AuthContext'

const dateInput = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const startRange = days => { const date = new Date(); date.setDate(date.getDate() - days + 1); return dateInput(date) }
const today = () => dateInput(new Date())
const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value || 0)
const countCategories = nodes => nodes.reduce((count, node) => count + 1 + countCategories(node.children || []), 0)
const prettyDate = value => new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

function RevenueChart({ points, loading }) {
  const width = 760, height = 240, padX = 48, padTop = 22, padBottom = 38
  const values = points.map(point => point.revenue)
  const max = Math.max(...values, 1)
  const chartHeight = height - padTop - padBottom
  const chartWidth = width - padX * 2
  const coords = points.map((point, index) => ({ ...point, x: padX + (points.length <= 1 ? chartWidth / 2 : index * chartWidth / (points.length - 1)), y: padTop + chartHeight - point.revenue / max * chartHeight }))
  const path = coords.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ')
  const area = `${path} L ${padX + chartWidth} ${height - padBottom} L ${padX} ${height - padBottom} Z`
  const step = Math.max(1, Math.ceil(points.length / 6))
  const fmtAxis = value => value >= 100000 ? `₹${(value / 100000).toFixed(1)}L` : value >= 1000 ? `₹${(value / 1000).toFixed(0)}k` : `₹${Math.round(value)}`
  return <div className="relative mt-4 min-w-0">
    {loading && <div className="absolute inset-0 z-10 grid place-items-center rounded-xl bg-white/60 backdrop-blur-[1px]"><RefreshCw size={18} className="animate-spin text-orange-600" /></div>}
    {!points.some(point => point.revenue > 0) && !loading && <div className="pointer-events-none absolute inset-0 z-[1] grid place-items-center pb-8 text-sm text-slate-400">No revenue in this date range</div>}
    <div className="w-full overflow-hidden"><svg viewBox={`0 0 ${width} ${height}`} className="h-[220px] w-full overflow-visible" role="img" aria-label="Revenue by day chart" preserveAspectRatio="none">
      <defs><linearGradient id="revenue-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#ea7b36" stopOpacity=".24" /><stop offset="100%" stopColor="#ea7b36" stopOpacity="0" /></linearGradient></defs>
      {[0, 1, 2, 3].map(index => { const y = padTop + index * chartHeight / 3; const value = max * (1 - index / 3); return <g key={index}><line x1={padX} x2={width - padX} y1={y} y2={y} stroke="#e9e6e1" strokeDasharray="4 6" /><text x={padX - 9} y={y + 4} textAnchor="end" fill="#99938c" fontSize="10">{fmtAxis(value)}</text></g> })}
      {points.length > 1 && <path d={area} fill="url(#revenue-fill)" />}{coords.length > 1 && <path d={path} fill="none" stroke="#d96f32" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />}
      {coords.map((point, index) => <g key={point.date}><circle cx={point.x} cy={point.y} r={coords.length <= 14 ? 4 : 2.5} fill="#fff" stroke="#d96f32" strokeWidth="2" vectorEffect="non-scaling-stroke"><title>{prettyDate(point.date)} · {money(point.revenue)} · {point.orders} orders</title></circle>{(index % step === 0 || index === coords.length - 1) && <text x={point.x} y={height - 12} textAnchor="middle" fill="#99938c" fontSize="10">{prettyDate(point.date)}</text>}</g>)}
    </svg></div>
  </div>
}

export default function DashboardHome() {
  const { user } = useAuth()
  const [restaurant, setRestaurant] = useState(null)
  const [stats, setStats] = useState({ categories: 0, items: 0 })
  const [summary, setSummary] = useState(null)
  const [daily, setDaily] = useState([])
  const [topItems, setTopItems] = useState([])
  const [initialLoading, setInitialLoading] = useState(true)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [analyticsError, setAnalyticsError] = useState('')
  const [preset, setPreset] = useState('7d')
  const [from, setFrom] = useState(() => startRange(7))
  const [to, setTo] = useState(today)
  const [lastUpdated, setLastUpdated] = useState(null)
  const requestVersion = useRef(0)

  const loadAnalytics = useCallback(async () => {
    const version = ++requestVersion.current
    setAnalyticsLoading(true)
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
      const { data } = await getOrderAnalytics({ from, to, timezone })
      if (version !== requestVersion.current) return
      setSummary(data.data.summary); setDaily(data.data.daily); setTopItems(data.data.topItems); setAnalyticsError(''); setLastUpdated(new Date())
    } catch (error) { if (version === requestVersion.current) setAnalyticsError(error.response?.data?.message || 'Analytics could not be loaded. Please try again.') }
    finally { if (version === requestVersion.current) setAnalyticsLoading(false) }
  }, [from, to])

  useEffect(() => {
    Promise.all([getMyRestaurant(), getCategories(), getMenuItems()]).then(([r, cats, items]) => {
      setRestaurant(r.data.data.restaurant)
      setStats({ categories: countCategories(cats.data.data.categories), items: items.data.count })
    }).catch(() => {}).finally(() => setInitialLoading(false))
  }, [])
  useEffect(() => {
    loadAnalytics()
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') loadAnalytics() }, 60000)
    return () => { window.clearInterval(timer); requestVersion.current += 1 }
  }, [loadAnalytics])

  const chartPoints = useMemo(() => {
    const lookup = new Map(daily.map(point => [point._id, point]))
    const start = new Date(`${from}T00:00:00`), end = new Date(`${to}T00:00:00`)
    const span = Math.max(0, Math.round((end - start) / 86400000))
    if (span > 366) return daily.map(point => ({ date: point._id, revenue: point.revenue, orders: point.orders }))
    return Array.from({ length: span + 1 }, (_, index) => { const date = new Date(start); date.setDate(start.getDate() + index); const key = dateInput(date), point = lookup.get(key); return { date: key, revenue: point?.revenue || 0, orders: point?.orders || 0 } })
  }, [daily, from, to])

  const choosePreset = value => {
    setPreset(value)
    const end = today(); setTo(end)
    if (value === 'today') setFrom(end)
    else if (value === '7d') setFrom(startRange(7))
    else if (value === '30d') setFrom(startRange(30))
    else if (value === 'month') { const date = new Date(); date.setDate(1); setFrom(dateInput(date)) }
  }

  if (initialLoading) return <div className="flex h-64 items-center justify-center"><Spinner size="lg" /></div>
  const cancelledRate = summary?.totalOrders ? Math.round(summary.cancelledOrders / summary.totalOrders * 100) : 0
  const metrics = [
    { label: 'Revenue', value: money(summary?.revenue), note: 'excluding cancelled orders', icon: CircleDollarSign, tint: 'bg-orange-50 text-orange-600' },
    { label: 'Total orders', value: summary?.totalOrders ?? '—', note: `${summary?.activeOrders || 0} currently active`, icon: ClipboardList, tint: 'bg-blue-50 text-blue-600' },
    { label: 'Average order', value: money(summary?.averageOrderValue), note: 'per non-cancelled order', icon: TrendingUp, tint: 'bg-emerald-50 text-emerald-600' },
    { label: 'Items sold', value: summary?.itemsSold ?? '—', note: `${summary?.completedOrders || 0} completed orders`, icon: ShoppingBasket, tint: 'bg-violet-50 text-violet-600' },
  ]

  return <div className="mx-auto flex max-w-7xl flex-col gap-6 pb-8">
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-orange-600">RESTAURANT OVERVIEW</p><h1 className="mt-1 text-2xl font-bold" style={{ color: 'var(--color-text)' }}>Good to see you, {user?.name?.split(' ')[0]} 👋</h1><p className="mt-1 text-sm" style={{ color: 'var(--color-muted)' }}>Track sales, orders, and what guests love.</p></div><div className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-muted)' }}><span className="h-2 w-2 rounded-full bg-emerald-500" />{lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Loading analytics'}</div></header>
    {restaurant && <StatusBanner status={restaurant.status} reason={restaurant.rejectionReason} />}

    <Card className="overflow-hidden p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center"><div><h2 className="text-base font-bold" style={{ color: 'var(--color-text)' }}>Sales overview</h2><p className="mt-1 text-xs" style={{ color: 'var(--color-muted)' }}>Revenue and order performance for your selected dates</p></div>
        <div className="dashboard-range-controls flex flex-wrap items-center gap-2"><div className="dashboard-range-presets flex rounded-lg border p-1" style={{ borderColor: 'var(--color-border)' }}>{[['today', 'Today'], ['7d', '7 days'], ['30d', '30 days'], ['month', 'This month'], ['custom', 'Custom']].map(([key, label]) => <button key={key} onClick={() => key === 'custom' ? setPreset('custom') : choosePreset(key)} className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${preset === key ? 'bg-orange-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50'}`}>{label}</button>)}</div>
          <div className="dashboard-range-dates flex items-center gap-1.5 rounded-lg border px-2 py-1.5" style={{ borderColor: 'var(--color-border)' }}><CalendarDays size={14} className="text-slate-400" /><input aria-label="Start date" type="date" value={from} max={to} onChange={event => { setPreset('custom'); setFrom(event.target.value) }} className="w-[118px] bg-transparent text-xs text-slate-600 outline-none" /><span className="text-xs text-slate-300">–</span><input aria-label="End date" type="date" value={to} min={from} max={today()} onChange={event => { setPreset('custom'); setTo(event.target.value) }} className="w-[118px] bg-transparent text-xs text-slate-600 outline-none" /></div>
          <button onClick={loadAnalytics} disabled={analyticsLoading} aria-label="Refresh analytics" className="grid h-9 w-9 place-items-center rounded-lg border text-slate-500 transition hover:bg-slate-50 disabled:opacity-50" style={{ borderColor: 'var(--color-border)' }}><RefreshCw size={15} className={analyticsLoading ? 'animate-spin' : ''} /></button>
        </div>
      </div>
      {analyticsError ? <div className="mt-5 rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{analyticsError}</div> : <RevenueChart points={chartPoints} loading={analyticsLoading} />}
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs" style={{ borderColor: 'var(--color-border)', color: 'var(--color-muted)' }}><span><span className="mr-2 inline-block h-2 w-2 rounded-full bg-orange-500" />Revenue per day</span><span>{summary?.cancelledOrders || 0} cancelled · {cancelledRate}% cancellation rate</span></div>
    </Card>

    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(({ label, value, note, icon: Icon, tint }) => <Card key={label} className="p-4 sm:p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-medium" style={{ color: 'var(--color-muted)' }}>{label}</p><p className="mt-2 text-2xl font-bold tracking-tight" style={{ color: 'var(--color-text)' }}>{analyticsError ? '—' : value}</p></div><span className={`grid h-10 w-10 place-items-center rounded-xl ${tint}`}><Icon size={18} /></span></div><p className="mt-3 text-xs" style={{ color: 'var(--color-muted)' }}>{note}</p></Card>)}</section>

    <section className="grid gap-4 lg:grid-cols-[1.25fr_.75fr]">
      <Card className="p-4 sm:p-5"><div className="flex items-center justify-between"><div><h2 className="text-base font-bold" style={{ color: 'var(--color-text)' }}>Guest favourites</h2><p className="mt-1 text-xs" style={{ color: 'var(--color-muted)' }}>Best-selling dishes in this period</p></div><UtensilsCrossed size={18} className="text-orange-500" /></div>
        {analyticsError ? <p className="mt-6 text-sm text-slate-400">Top dishes unavailable.</p> : topItems.length ? <div className="mt-4 divide-y" style={{ borderColor: 'var(--color-border)' }}>{topItems.map((item, index) => <div key={item.name} className="flex items-center gap-3 py-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-orange-50 text-xs font-bold text-orange-700">{String(index + 1).padStart(2, '0')}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold" style={{ color: 'var(--color-text)' }}>{item.name}</p><p className="mt-0.5 text-xs" style={{ color: 'var(--color-muted)' }}>{item.quantity} sold</p></div><span className="text-sm font-semibold" style={{ color: 'var(--color-text-2)' }}>{money(item.revenue)}</span></div>)}</div> : <p className="py-8 text-center text-sm" style={{ color: 'var(--color-muted)' }}>No dishes sold in this period yet.</p>}
      </Card>
      <Card className="p-4 sm:p-5"><div className="flex items-center justify-between"><div><h2 className="text-base font-bold" style={{ color: 'var(--color-text)' }}>Restaurant at a glance</h2><p className="mt-1 text-xs" style={{ color: 'var(--color-muted)' }}>Keep your operations in shape</p></div><Store size={18} className="text-orange-500" /></div><div className="mt-4 grid grid-cols-2 gap-3">{[{ label: 'Categories', value: stats.categories }, { label: 'Menu items', value: stats.items }, { label: 'Completed', value: summary?.completedOrders ?? '—' }, { label: 'Active now', value: summary?.activeOrders ?? '—' }].map(stat => <div key={stat.label} className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{stat.label}</p><p className="mt-1 text-lg font-bold text-slate-800">{stat.value}</p></div>)}</div><div className="mt-4 flex gap-2"><Link to="/dashboard/orders" className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-orange-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-orange-700"><Clock3 size={14} /> View orders <ArrowRight size={14} /></Link><Link to="/dashboard/menu/categories" aria-label="Manage menu" className="grid w-10 place-items-center rounded-lg border text-slate-500 hover:bg-slate-50" style={{ borderColor: 'var(--color-border)' }}><UtensilsCrossed size={15} /></Link></div></Card>
    </section>
  </div>
}
