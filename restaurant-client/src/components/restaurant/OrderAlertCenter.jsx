import { useEffect, useState } from 'react'
import { Check, Clock3, Printer, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { getMyRestaurant } from '../../api/restaurant.api'
import useOrderRealtime from '../../hooks/useOrderRealtime'
import OrderBill from './OrderBill'
import { orderFulfilmentLabel } from '../../utils/orderFulfilment'

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value || 0)

export default function OrderAlertCenter() {
  const { incomingOrders, acceptOrder, dismissOrder } = useOrderRealtime()
  const [restaurant, setRestaurant] = useState(null)
  const [printingOrder, setPrintingOrder] = useState(null)
  const [accepting, setAccepting] = useState(false)
  const order = incomingOrders[0]

  useEffect(() => {
    getMyRestaurant().then(({ data }) => setRestaurant(data.data.restaurant)).catch(() => {})
  }, [])

  useEffect(() => {
    if (!printingOrder) return undefined
    const clearPrint = () => setPrintingOrder(null)
    window.addEventListener('afterprint', clearPrint, { once: true })
    const frame = window.requestAnimationFrame(() => window.print())
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('afterprint', clearPrint)
    }
  }, [printingOrder])

  const acceptAndPrint = async () => {
    if (!order || accepting) return
    setAccepting(true)
    try {
      const acceptedOrder = await acceptOrder(order)
      toast.success(`Order ${order.orderNumber} accepted. Opening print dialog…`)
      setPrintingOrder(acceptedOrder)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not accept this order.')
    } finally {
      setAccepting(false)
    }
  }

  return <>
    {order && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/55 p-3 backdrop-blur-sm sm:p-6">
      <section role="dialog" aria-modal="true" aria-labelledby="new-order-title" className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-start justify-between gap-4 bg-orange-600 px-5 py-4 text-white sm:px-6">
          <div><p className="text-xs font-bold uppercase tracking-[.18em] text-orange-100">New order received</p><h2 id="new-order-title" className="mt-1 text-2xl font-bold">{order.orderNumber}</h2></div>
          <button type="button" onClick={() => dismissOrder(order._id)} aria-label="Handle this order later" className="rounded-lg p-2 text-white/90 transition hover:bg-white/15"><X size={20} /></button>
        </header>
        <div className="max-h-[55vh] overflow-y-auto px-5 py-4 sm:px-6">
          <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
            <span className="inline-flex items-center gap-1.5"><Clock3 size={15} />{new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            <span className="font-semibold text-slate-800">{orderFulfilmentLabel(order)}</span>
            <span>{order.customerName}{order.customerPhone ? ` · ${order.customerPhone}` : ''}</span>
          </div>
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 px-3">
            {order.items?.map((item, index) => <div key={`${item.name}-${index}`} className="flex justify-between gap-4 py-3 text-sm"><span className="text-slate-700"><b className="mr-2 text-orange-600">{item.quantity}×</b>{item.name}{item.portion ? ` (${item.portion === 'half' ? 'Half' : 'Full'})` : ''}</span><span className="shrink-0 font-medium text-slate-600">{money(item.quantity * item.unitPrice)}</span></div>)}
          </div>
          {order.note && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900"><b>Kitchen note:</b> {order.note}</p>}
          <div className="mt-4 flex justify-between border-t border-dashed border-slate-200 pt-4 text-sm"><span className="font-semibold uppercase tracking-wide text-slate-500">Subtotal</span><strong className="text-lg text-slate-900">{money(order.subtotal)}</strong></div>
        </div>
        <footer className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50 p-4 sm:flex-row sm:justify-end sm:px-6">
          <button type="button" onClick={() => dismissOrder(order._id)} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-white">Handle later</button>
          <button type="button" disabled={accepting} onClick={acceptAndPrint} className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-orange-700 disabled:opacity-60"><Check size={16} />{accepting ? 'Accepting…' : <><Printer size={15} /> Accept & print bill</>}</button>
        </footer>
      </section>
    </div>}
    <OrderBill order={printingOrder} restaurant={restaurant} />
  </>
}
