import { Check, Clock3, RefreshCw, UtensilsCrossed } from 'lucide-react'

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value || 0)
const activeStatuses = new Set(['new', 'preparing', 'ready'])
const statusLabels = { new: 'Received', preparing: 'Preparing', ready: 'Ready to serve', completed: 'Completed', cancelled: 'Cancelled' }

function OrderCard({ order }) {
  return <article className="guest-order-card">
    <div className="guest-order-top">
      <div><strong>{order.orderNumber}</strong><span>{new Date(order.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span></div>
      <span className={`order-status status-${order.status}`}><i />{order.status === 'ready' && ['delivery', 'takeaway'].includes(order.orderType) ? 'Ready' : statusLabels[order.status] || order.status}</span>
    </div>
    <div className="guest-order-lines">{order.items.map((item, index) => <div key={`${order._id}-${index}`}><span><b>{item.quantity}×</b>{item.name}{item.portion ? ` (${item.portion === 'half' ? 'Half' : 'Full'})` : ''}</span><span>{money(item.quantity * item.unitPrice)}</span></div>)}</div>
    <div className="guest-order-bottom"><span>{order.orderType === 'delivery' ? `Delivery · ${order.deliveryAddress?.label || 'Address'}` : order.orderType === 'takeaway' ? 'Takeaway' : `Table ${order.tableNumber || 'order'}`}</span><strong>{money(order.subtotal)}</strong></div>
  </article>
}

export default function GuestOrdersPanel({ orders, loading, error, onRefresh, onClose }) {
  const activeOrders = orders.filter(order => activeStatuses.has(order.status))
  const pastOrders = orders.filter(order => !activeStatuses.has(order.status))

  return <div className="drawer-backdrop order-backdrop" onClick={onClose}>
    <aside className="cart-drawer guest-orders-drawer" onClick={event => event.stopPropagation()}>
      <div className="drawer-head"><div><span className="eyebrow">YOUR VISITS</span><h2>Your orders</h2></div><button className="icon-button" aria-label="Refresh orders" onClick={onRefresh}><RefreshCw size={16} /></button></div>
      <div className="guest-orders-scroll">
        {error && <p className="guest-orders-error">{error}</p>}
        {loading && !orders.length && <div className="guest-orders-empty"><Clock3 size={20} /><p>Loading your orders…</p></div>}
        {!loading && !error && !orders.length && <div className="guest-orders-empty"><span><UtensilsCrossed size={20} /></span><h3>No orders yet</h3><p>Orders placed from this browser will appear here.</p></div>}
        {activeOrders.length > 0 && <section className="guest-order-section"><h3>In progress <span>{activeOrders.length}</span></h3>{activeOrders.map(order => <OrderCard key={order._id} order={order} />)}</section>}
        {pastOrders.length > 0 && <section className="guest-order-section"><h3>Previous orders</h3>{pastOrders.map(order => <OrderCard key={order._id} order={order} />)}</section>}
        {!loading && error && orders.length === 0 && <div className="guest-orders-empty"><span><Clock3 size={20} /></span><p>Try refreshing in a moment.</p></div>}
      </div>
      <p className="guest-order-footnote"><Check size={13} /> Order status refreshes automatically</p>
    </aside>
  </div>
}
