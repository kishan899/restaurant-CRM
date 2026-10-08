import { useCallback, useEffect, useRef, useState } from 'react'
import { BellRing, Check, ChefHat, Clock3, LoaderCircle, Printer, RefreshCw, UtensilsCrossed } from 'lucide-react'
import toast from 'react-hot-toast'
import { getOrders, updateOrderStatus } from '../../api/order.api'
import { getMyRestaurant } from '../../api/restaurant.api'
import Card from '../../components/ui/Card'
import Spinner from '../../components/ui/Spinner'
import OrderBill from '../../components/restaurant/OrderBill'
import useOrderRealtime from '../../hooks/useOrderRealtime'
import { enablePushNotifications, getPushDiagnostics } from '../../services/pushNotifications'
import { sendPushTest } from '../../api/notification.api'

const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value || 0)
const steps = { new: 'Accept order', preparing: 'Mark ready', ready: 'Complete order' }
const nextStatus = { new: 'preparing', preparing: 'ready', ready: 'completed' }
const statusColor = { new: ['#fff7ed', '#c2410c'], preparing: ['#eff6ff', '#1d4ed8'], ready: ['#ecfdf5', '#047857'], completed: ['#f1f5f9', '#64748b'], cancelled: ['#fef2f2', '#b91c1c'] }

export default function OrdersPage() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [connectionError, setConnectionError] = useState('')
  const [lastUpdated, setLastUpdated] = useState(null)
  const [restaurant, setRestaurant] = useState(null)
  const [printingOrder, setPrintingOrder] = useState(null)
  const [pushEnabled, setPushEnabled] = useState(false)
  const [pushLoading, setPushLoading] = useState(false)
  const [pushTestLoading, setPushTestLoading] = useState(false)
  const [pushDiagnostics, setPushDiagnostics] = useState(null)
  const { socket, connected, receiveNewOrder } = useOrderRealtime()
  const requestVersion = useRef(0)
  const knownOrderIds = useRef(null)

  const load = useCallback(async ({ manual = false } = {}) => {
    const version = ++requestVersion.current
    if (manual) setRefreshing(true)
    try {
      const { data } = await getOrders()
      if (version !== requestVersion.current) return
      const nextOrders = data.data.orders
      const nextIds = new Set(nextOrders.map(order => order._id))
      if (knownOrderIds.current) {
        const newOrders = nextOrders.filter(order => !knownOrderIds.current.has(order._id) && order.status === 'new')
        newOrders.forEach(receiveNewOrder)
      }
      knownOrderIds.current = nextIds
      setOrders(nextOrders)
      setLastUpdated(new Date())
      setConnectionError('')
    } catch (error) {
      if (version !== requestVersion.current) return
      const message = error.response?.data?.message || 'Could not refresh orders. Check your connection.'
      setConnectionError(message)
      if (manual) toast.error(message)
    } finally {
      if (version === requestVersion.current) { setLoading(false); setRefreshing(false) }
    }
  }, [receiveNewOrder])

  useEffect(() => {
    const initialLoad = window.setTimeout(load, 0)
    getMyRestaurant().then(({ data }) => setRestaurant(data.data.restaurant)).catch(() => {})
    getPushDiagnostics().then(setPushDiagnostics).catch(error => console.warn('[push-debug] Could not load diagnostics.', error.response?.data?.message || error.message))
    return () => { window.clearTimeout(initialLoad); requestVersion.current += 1 }
  }, [load])

  useEffect(() => {
    if (connected) return undefined
    const refreshIfVisible = () => { if (document.visibilityState === 'visible') load() }
    const timer = window.setInterval(refreshIfVisible, 30000)
    document.addEventListener('visibilitychange', refreshIfVisible)
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', refreshIfVisible) }
  }, [load, connected])

  useEffect(() => {
    if (!socket) return undefined
    const onNewOrder = (order) => {
      knownOrderIds.current?.add(order._id)
      setOrders((current) => [order, ...current.filter((item) => item._id !== order._id)])
      setLastUpdated(new Date())
      setConnectionError('')
    }
    const onOrderUpdated = (order) => {
      setOrders((current) => current.map((item) => item._id === order._id ? order : item))
    }
    socket.on('order:new', onNewOrder)
    socket.on('order:updated', onOrderUpdated)
    return () => { socket.off('order:new', onNewOrder); socket.off('order:updated', onOrderUpdated) }
  }, [socket])

  const enablePush = async () => {
    setPushLoading(true)
    try {
      await enablePushNotifications()
      setPushEnabled(true)
      getPushDiagnostics().then(setPushDiagnostics).catch(() => {})
      toast.success('Push order alerts are enabled on this device.')
    } catch (error) {
      console.error('[push-debug] Push registration failed.', {
        code: error.code,
        status: error.response?.status,
        message: error.response?.data?.message || error.message,
      })
      toast.error(error.response?.data?.message || error.message || 'Could not enable push notifications.')
    } finally {
      setPushLoading(false)
    }
  }

  const testPush = async () => {
    setPushTestLoading(true)
    try {
      const { data } = await sendPushTest()
      console.info('[push-debug] Backend accepted test push.', data.data?.result)
      toast.success('Test push sent. Check this device and backend logs.')
    } catch (error) {
      const result = error.response?.data?.data?.result
      console.error('[push-debug] Test push failed.', { status: error.response?.status, result, message: error.response?.data?.message || error.message })
      toast.error(result?.failureCodes?.length
        ? `Push failed: ${result.failureCodes.join(', ')}`
        : error.response?.data?.message || error.message || 'Test push failed.')
      getPushDiagnostics().then(setPushDiagnostics).catch(() => {})
    } finally {
      setPushTestLoading(false)
    }
  }

  useEffect(() => {
    if (!printingOrder) return undefined
    const clearPrint = () => setPrintingOrder(null)
    window.addEventListener('afterprint', clearPrint, { once: true })
    const frame = window.requestAnimationFrame(() => window.print())
    return () => { window.cancelAnimationFrame(frame); window.removeEventListener('afterprint', clearPrint) }
  }, [printingOrder])

  const advance = async order => {
    const status = nextStatus[order.status]
    if (!status) return
    setBusy(order._id)
    try {
      const { data } = await updateOrderStatus(order._id, status)
      requestVersion.current += 1
      setOrders(current => current.map(currentOrder => currentOrder._id === order._id ? data.data.order : currentOrder))
      toast.success(`Order ${order.orderNumber} updated`)
      await load()
    } catch (error) { toast.error(error.response?.data?.message || 'Could not update order') }
    finally { setBusy('') }
  }

  const active = orders.filter(order => !['completed', 'cancelled'].includes(order.status))
  if (loading) return <div className="flex h-64 items-center justify-center"><Spinner size="lg" /></div>

  return <div className="mx-auto flex max-w-5xl flex-col gap-6">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-orange-600">LIVE SERVICE</p><h1 className="mt-1 text-2xl font-bold" style={{ color: 'var(--color-text)' }}>Orders <span className="ml-1 text-base font-medium text-slate-400">{active.length} active</span></h1><p className="mt-1 text-sm" style={{ color: 'var(--color-muted)' }}>{connectionError || `${connected ? 'Live connection active' : 'Reconnecting · automatic refresh enabled'}${lastUpdated ? ` · Updated ${lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : ''}`}</p></div><div className="flex flex-wrap gap-2"><button onClick={enablePush} disabled={pushEnabled || pushLoading} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium disabled:opacity-60" style={{ borderColor: 'var(--color-border-2)', color: 'var(--color-text-2)' }}><BellRing size={15} />{pushLoading ? 'Enabling…' : pushEnabled ? 'Push alerts on' : 'Enable push alerts'}</button><button onClick={testPush} disabled={pushTestLoading} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium disabled:opacity-60" style={{ borderColor: 'var(--color-border-2)', color: 'var(--color-text-2)' }}><BellRing size={15} />{pushTestLoading ? 'Testing…' : 'Test push'}</button><button onClick={() => load({ manual: true })} disabled={refreshing} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium disabled:opacity-60" style={{ borderColor: 'var(--color-border-2)', color: 'var(--color-text-2)' }}><RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} /> Refresh</button></div></header>

    {pushDiagnostics && <p className="-mt-4 text-xs" style={{ color: 'var(--color-muted)' }}>Push debug · permission: {pushDiagnostics.browserPermission} · saved devices: {pushDiagnostics.tokenCount} · server config: {pushDiagnostics.configured ? 'ready' : `missing ${pushDiagnostics.missingKeys.join(', ')}`} · project match: {pushDiagnostics.projectMatches ? 'yes' : 'no'} · CRM HTTPS URL: {pushDiagnostics.appUrlValid ? 'valid' : 'invalid'}</p>}

    {!orders.length ? <Card className="flex min-h-72 flex-col items-center justify-center p-8 text-center"><span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-orange-50 text-orange-600"><UtensilsCrossed size={24} /></span><h2 className="font-semibold" style={{ color: 'var(--color-text)' }}>Ready when the first order arrives</h2><p className="mt-1 max-w-sm text-sm" style={{ color: 'var(--color-muted)' }}>Guests can scan a table QR, browse your menu and send orders straight here.</p></Card> : <div className="grid gap-4 lg:grid-cols-2">{orders.map(order => {
      const [bg, fg] = statusColor[order.status] || statusColor.new
      return <Card key={order._id} className="overflow-hidden">
        <div className="flex items-start justify-between border-b p-4" style={{ borderColor: 'var(--color-border)' }}><div><div className="flex items-center gap-2"><span className="text-lg font-bold" style={{ color: 'var(--color-text)' }}>{order.orderNumber}</span><span className="rounded-full px-2.5 py-1 text-[10px] font-bold capitalize" style={{ backgroundColor: bg, color: fg }}>{order.status}</span></div><p className="mt-1 text-xs" style={{ color: 'var(--color-muted)' }}>{new Date(order.createdAt).toLocaleString()} · {order.tableNumber ? `Table ${order.tableNumber}` : 'Walk-in'}</p></div><div className="text-right"><p className="text-xs" style={{ color: 'var(--color-muted)' }}>SUBTOTAL</p><p className="text-lg font-bold" style={{ color: 'var(--color-text)' }}>{money(order.subtotal)}</p></div></div>
        <div className="px-4 py-3"><div className="mb-3 flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--color-text)' }}><ChefHat size={15} className="text-orange-600" />{order.customerName}{order.customerPhone && <span className="font-normal text-slate-400">· {order.customerPhone}</span>}</div><div className="flex flex-col gap-2">{order.items.map((item, index) => <div key={`${item.name}-${index}`} className="flex justify-between text-sm"><span style={{ color: 'var(--color-text-2)' }}><b className="mr-2 text-orange-600">{item.quantity}×</b>{item.name}</span><span style={{ color: 'var(--color-muted)' }}>{money(item.quantity * item.unitPrice)}</span></div>)}</div>{order.note && <p className="mt-3 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-900">Kitchen note: {order.note}</p>}</div>
        <div className="flex flex-wrap justify-end gap-2 border-t p-3" style={{ borderColor: 'var(--color-border)' }}><button onClick={() => setPrintingOrder(order)} className="flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition hover:bg-slate-50" style={{ borderColor: 'var(--color-border-2)', color: 'var(--color-text-2)' }}><Printer size={14} /> Print bill</button>{nextStatus[order.status] && <button disabled={busy === order._id} onClick={() => advance(order)} className="flex items-center gap-2 rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-60">{busy === order._id ? <LoaderCircle size={14} className="animate-spin" /> : order.status === 'ready' ? <Check size={14} /> : <Clock3 size={14} />}{steps[order.status]}</button>}</div>
      </Card>
    })}</div>}
    <OrderBill order={printingOrder} restaurant={restaurant} />
  </div>
}
