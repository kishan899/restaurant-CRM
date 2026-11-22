import { useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import { deliveryAddressText, orderFulfilmentLabel } from '../../utils/orderFulfilment'

const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value || 0)

export default function OrderBill({ order, restaurant }) {
  useLayoutEffect(() => {
    if (!order) return undefined
    document.body.classList.add('printing-order-bill')
    return () => document.body.classList.remove('printing-order-bill')
  }, [order])

  if (!order) return null
  const address = [restaurant?.address?.street, restaurant?.address?.area, restaurant?.address?.city].filter(Boolean).join(', ')
  return createPortal(<section id="order-bill-print" aria-hidden="true">
    <header className="bill-brand">
      {restaurant?.logo?.url && <img src={restaurant.logo.url} alt={`${restaurant.name || 'Restaurant'} logo`} />}
      <div><h1>{restaurant?.name || 'Restaurant'}</h1>{restaurant?.cuisineType?.length > 0 && <p>{restaurant.cuisineType.join(' · ')}</p>}</div>
    </header>
    {address && <p className="bill-center">{address}</p>}
    {restaurant?.contact && <p className="bill-center">{restaurant.contact}</p>}
    <div className="bill-rule bill-dashed" />
    <div className="bill-title-row"><strong>ORDER BILL</strong><span>{order.status}</span></div>
    <div className="bill-meta"><span>Order</span><b>{order.orderNumber}</b></div>
    <div className="bill-meta"><span>Date</span><b>{new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</b></div>
    <div className="bill-meta"><span>Order type</span><b>{orderFulfilmentLabel(order)}</b></div>
    {order.orderType === 'delivery' && order.deliveryAddress && <div className="bill-meta"><span>Deliver to</span><b>{deliveryAddressText(order.deliveryAddress)}</b></div>}
    <div className="bill-meta"><span>Guest</span><b>{order.customerName}</b></div>
    {order.customerPhone && <div className="bill-meta"><span>Phone</span><b>{order.customerPhone}</b></div>}
    <div className="bill-rule bill-dashed" />
    <div className="bill-items-heading"><span>ITEM</span><span>AMOUNT</span></div>
    <div className="bill-rule" />
    <div className="bill-items">{order.items.map((item, index) => <div className="bill-item" key={`${item.name}-${index}`}>
      <div className="bill-item-name">{item.name}{item.portion ? ` (${item.portion === 'half' ? 'Half' : 'Full'})` : ''}</div>
      <div className="bill-item-price"><span>{item.quantity} × {money(item.unitPrice)}</span><b>{money(item.quantity * item.unitPrice)}</b></div>
    </div>)}</div>
    {order.note && <div className="bill-note"><b>Guest note</b><p>{order.note}</p></div>}
    <div className="bill-rule bill-dashed" />
    <div className="bill-subtotal"><span>SUBTOTAL</span><strong>{money(order.subtotal)}</strong></div>
    <p className="bill-thanks">Thank you for your order!</p>
    <footer>Powered by DineDesk</footer>
  </section>, document.body)
}
