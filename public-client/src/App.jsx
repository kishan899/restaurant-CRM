import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ArrowLeft, Check, Clock3, Minus, Moon, Plus, Search, ShoppingBag, Sun, X } from 'lucide-react'
import { getMenuTheme } from './themes'
import usePublicMenu from './hooks/usePublicMenu'
import usePlaceOrder from './hooks/usePlaceOrder'
import useGuestOrders from './hooks/useGuestOrders'
import GuestOrdersPanel from './components/GuestOrdersPanel'
import SlideToOrder from './components/SlideToOrder'
import ProductSheet from './components/ProductSheet'

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value || 0)
const flatten = (nodes = []) => nodes.flatMap((node) => [node, ...flatten(node.children || [])])

function FoodCard({ item, quantity, onOpen, offline }) {
  const hasPortions = item.portionPrices?.half != null || item.portionPrices?.full != null
  return <article className={`food-card${item.image?.url ? ' has-image' : ''}`}>
    <div className="food-copy">
      <div className="food-title-row"><h3><span className={`diet-mark ${item.isVeg ? 'veg' : 'nonveg'}`} title={item.isVeg ? 'Vegetarian' : 'Non-vegetarian'} aria-label={item.isVeg ? 'Vegetarian' : 'Non-vegetarian'}><i /></span>{item.name}</h3><strong>{hasPortions && item.portionPrices?.half != null && item.portionPrices?.full != null ? 'From ' : ''}{money(item.price)}</strong></div>
      {item.description && <p>{item.description}</p>}
      <div className="food-bottom">{item.prepTime && <span className="prep-time"><Clock3 size={13} /> {item.prepTime} min</span>}{offline ? <span className="offline-order-hint">Orders paused</span> : <button className="add-button" onClick={() => onOpen(item)} aria-label={`View ${item.name} and add to order`}><Plus size={15} /> {quantity ? `Add more · ${quantity}` : 'Add'}</button>}</div>
    </div>
    {item.image?.url && <button className="food-image-wrap" onClick={() => onOpen(item)} aria-label={`View ${item.name}`}><img className="food-image" src={item.image.url} alt="" loading="lazy" /></button>}
  </article>
}

export default function App() {
  const { token } = useParams()
  const { data: payload, loading, error } = usePublicMenu(token)
  const { placeOrder: sendOrder, placing, error: orderError } = usePlaceOrder()
  const [cart, setCart] = useState({})
  const [selectedItem, setSelectedItem] = useState(null)
  const [active, setActive] = useState('all')
  const [diet, setDiet] = useState('all')
  const [search, setSearch] = useState('')
  const [cartOpen, setCartOpen] = useState(false)
  const [ordersOpen, setOrdersOpen] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [customer, setCustomer] = useState({ name: '', phone: '', note: '' })
  const [placed, setPlaced] = useState(null)
  const [themeMode, setThemeMode] = useState(() => localStorage.getItem('menu-mode') || 'light')

  useEffect(() => {
    setActive('all')
    setDiet('all')
    setSearch('')
    setCart({})
    setSelectedItem(null)
  }, [token])

  const parentCategories = payload?.menu || []
  const allCategories = useMemo(() => flatten(parentCategories), [parentCategories])
  const allItems = useMemo(() => allCategories.flatMap(cat => cat.items || []), [allCategories])
  const searchable = search.trim().toLowerCase()
  const matchesSearch = (item) => (diet === 'all' || item.isVeg === (diet === 'veg')) && `${item.name} ${item.description || ''}`.toLowerCase().includes(searchable)
  const categoryCount = category => flatten([category]).reduce((count, node) => count + (node.items || []).filter(matchesSearch).length, 0)
  const visibleParents = active === 'all' ? parentCategories : parentCategories.filter(category => category._id === active)
  const visibleItemCount = visibleParents.reduce((count, category) => count + categoryCount(category), 0)
  const cartItems = allItems.flatMap(item => [null, 'half', 'full'].map(portion => {
    const key = `${item._id}:${portion || 'single'}`
    if (!cart[key]) return null
    return { key, item, portion, quantity: cart[key], price: portion ? item.portionPrices?.[portion] : item.price }
  }).filter(Boolean))
  const count = Object.values(cart).reduce((sum, qty) => sum + qty, 0)
  const subtotal = cartItems.reduce((sum, line) => sum + line.price * line.quantity, 0)
  const restaurant = payload?.restaurant
  const { orders, loading: ordersLoading, error: ordersError, refresh: refreshOrders } = useGuestOrders(restaurant?._id)
  const theme = restaurant?.menuTheme || 'bistro'
  const MenuTheme = getMenuTheme(theme)
  const updateQty = (key, delta) => setCart(current => {
    const next = { ...current }, qty = (next[key] || 0) + delta
    if (qty <= 0) delete next[key]; else next[key] = Math.min(30, qty)
    return next
  })
  const addItem = (item, portion, quantity) => updateQty(`${item._id}:${portion || 'single'}`, quantity)

  const renderCategory = (category, depth = 0) => {
    const items = (category.items || []).filter(matchesSearch)
    const children = (category.children || []).map(child => renderCategory(child, depth + 1)).filter(Boolean)
    if (!items.length && !children.length) return null
    return <section className={`menu-category-section${depth ? ' subcategory-section' : ''}`} key={category._id}>
      <div className="menu-section-heading"><h2 className={depth ? 'subcategory-title' : ''}>{category.name}</h2>{!depth && <span>{categoryCount(category)} dishes</span>}</div>
      {items.length > 0 && <div className="item-grid">{items.map(item => <FoodCard key={item._id} item={item} quantity={['single', 'half', 'full'].reduce((sum, portion) => sum + (cart[`${item._id}:${portion}`] || 0), 0)} onOpen={setSelectedItem} offline={!restaurant?.isAcceptingOrders} />)}</div>}
      {children}
    </section>
  }

  useEffect(() => { localStorage.setItem('menu-mode', themeMode) }, [themeMode])

  async function placeOrder() {
    if (!customer.name.trim() || placing) return
    try {
      const order = await sendOrder({ restaurantId: restaurant._id, tableToken: token, customerName: customer.name, customerPhone: customer.phone, note: customer.note, items: cartItems.map(line => ({ menuItemId: line.item._id, portion: line.portion, quantity: line.quantity })) })
      await refreshOrders()
      setPlaced(order); setCart({}); setCheckoutOpen(false); setCartOpen(false)
    } catch { /* The order hook exposes the API error beside the checkout form. */ }
  }

  if (loading) return <main className="loading-screen"><div className="loader-mark"><img src="/DineDesk.png" alt="DineDesk" /></div><span>Setting the table…</span></main>

  if (!token) return <main className="state-screen"><div className="state-card"><span className="eyebrow">YOUR TABLE IS WAITING</span><h1>Scan the QR to see the menu.</h1><p>Use the QR code on your table to open this restaurant’s menu and place an order.</p><span className="brand-small"><img src="/DineDesk.png" alt="" /> served with care</span></div></main>

  if (error && !payload) return <main className="state-screen"><div className="state-card"><span className="eyebrow">MENU UNAVAILABLE</span><h1>We couldn't find this table.</h1><p>{error}</p><span className="brand-small"><img src="/DineDesk.png" alt="" /> served with care</span></div></main>

  return <MenuTheme mode={themeMode}
      header={<header className="topbar"><a className="brand-lockup" href="#top">{restaurant.logo?.url ? <img className="brand-icon" src={restaurant.logo.url} alt="" /> : <span className="brand-icon brand-initial">{restaurant.name.charAt(0)}</span>}<span>{restaurant.name}</span></a><div className="top-actions"><span className="table-chip">Table {payload.table?.tableNumber || 'Menu'}</span><button className="orders-button" onClick={() => setOrdersOpen(true)}><ShoppingBag size={16} /><span>My orders</span>{orders.length > 0 && <b>{orders.length}</b>}</button><button className="icon-button" onClick={() => setThemeMode(mode => mode === 'light' ? 'dark' : 'light')} aria-label="Toggle color mode">{themeMode === 'light' ? <Moon size={18} /> : <Sun size={18} />}</button></div></header>}
      hero={<section className={`hero${restaurant.coverImage?.url ? ' has-cover' : ''}`}>
        <div className="hero-content"><span className="eyebrow hero-eyebrow">{restaurant.cuisineType?.join(' · ') || 'OUR MENU'}</span><h1>{restaurant.name}</h1>{restaurant.description && <p>{restaurant.description}</p>}<div className="hero-meta"><span className={`restaurant-availability-chip${restaurant.isAcceptingOrders ? ' is-online' : ' is-offline'}`}><i />{restaurant.isAcceptingOrders ? 'Taking orders' : 'Orders paused'}</span>{payload.table && <span>Table {payload.table.tableNumber}</span>}</div>{!restaurant.isAcceptingOrders && <p className="offline-menu-notice" role="status">You can browse the menu. Ordering is currently paused.</p>}</div>
        {restaurant.coverImage?.url && <img className="hero-cover" src={restaurant.coverImage.url} alt="" />}
      </section>}
      toolbar={<div className="menu-toolbar">
        <div className="menu-toolbar-heading"><h2>Menu</h2><span>{visibleItemCount} {visibleItemCount === 1 ? 'dish' : 'dishes'}</span></div>
        <div className="menu-tools"><label className="search-box"><Search size={18} /><input value={search} onChange={e => { setSearch(e.target.value); setActive('all') }} placeholder="Search dishes" aria-label="Search dishes" />{search && <button onClick={() => setSearch('')} aria-label="Clear search"><X size={16} /></button>}</label><div className="diet-filters" aria-label="Diet preference">{[['all', 'All'], ['veg', 'Veg'], ['nonveg', 'Non-veg']].map(([value, label]) => <button key={value} className={diet === value ? 'selected' : ''} onClick={() => { setDiet(value); setActive('all') }} aria-pressed={diet === value}>{label}</button>)}</div></div>
      </div>}
      navigation={<nav className="category-nav" aria-label="Menu categories">
        <button className={active === 'all' ? 'category-tab selected' : 'category-tab'} onClick={() => setActive('all')}>All items <span>{allItems.filter(matchesSearch).length}</span></button>
        {parentCategories.filter(category => categoryCount(category) > 0).map(category => <button key={category._id} className={active === category._id ? 'category-tab selected' : 'category-tab'} onClick={() => setActive(category._id)}>{category.name}<span>{categoryCount(category)}</span></button>)}</nav>}
      content={visibleItemCount ? visibleParents.map(category => renderCategory(category)) : <div className="empty-menu"><Search size={24} /><h3>No dishes found</h3><p>Try another search, category or food preference.</p><button onClick={() => { setSearch(''); setActive('all'); setDiet('all') }}>Show all dishes</button></div>}
      footer={<footer className="menu-footer">
        <span>{restaurant.name}</span><span>Menu powered by DineDesk</span>
      </footer>}
      overlays={<>

    {count > 0 && restaurant.isAcceptingOrders && <button className="cart-fab" onClick={() => setCartOpen(true)}><span className="cart-fab-icon"><ShoppingBag size={18} /><i>{count}</i></span><span>View your order</span><strong>{money(subtotal)}</strong></button>}
    {cartOpen && <div className="drawer-backdrop" onClick={() => setCartOpen(false)}><aside className="cart-drawer" onClick={e => e.stopPropagation()}><div className="drawer-head"><div><span className="eyebrow">YOUR TABLE</span><h2>Your order <span className="count-soft">({count})</span></h2></div><button className="icon-button" onClick={() => setCartOpen(false)}><X size={19} /></button></div>{cartItems.length ? <><div className="drawer-items">{cartItems.map(line => <div className="cart-line" key={line.key}><div className="cart-line-image">{line.item.image?.url ? <img src={line.item.image.url} alt="" /> : <span>{line.item.name.charAt(0)}</span>}</div><div className="cart-line-copy"><strong>{line.item.name}</strong><span>{line.portion ? `${line.portion === 'half' ? 'Half' : 'Full'} · ` : ''}{money(line.price)} each</span><div className="quantity-control small"><button onClick={() => updateQty(line.key, -1)} aria-label={`Remove one ${line.item.name}`}><Minus size={13} /></button><span>{line.quantity}</span><button onClick={() => updateQty(line.key, 1)} aria-label={`Add one ${line.item.name}`}><Plus size={13} /></button></div></div><b>{money(line.price * line.quantity)}</b></div>)}</div><div className="drawer-total"><div><span>Subtotal</span><b>{money(subtotal)}</b></div><small>Taxes, if applicable, are handled at the restaurant.</small><button className="checkout-button" onClick={() => setCheckoutOpen(true)}>Continue to details <span>{money(subtotal)}</span></button></div></> : <p className="empty-cart">Your order is empty. Add a dish you love.</p>}</aside></div>}
    {selectedItem && <ProductSheet key={selectedItem._id} item={selectedItem} cart={cart} offline={!restaurant.isAcceptingOrders} onClose={() => setSelectedItem(null)} onAdd={addItem} />}
    {checkoutOpen && <div className="modal-backdrop" onClick={() => setCheckoutOpen(false)}><form className="checkout-modal" onSubmit={event => event.preventDefault()} onClick={e => e.stopPropagation()}><div className="drawer-head"><div><span className="eyebrow">ALMOST THERE</span><h2>Your details</h2></div><button type="button" className="icon-button" onClick={() => setCheckoutOpen(false)}><X size={19} /></button></div><p className="checkout-intro">We'll send your order straight to the kitchen at table {payload.table?.tableNumber || '—'}.</p><label className="field-label">Your name<input autoFocus required maxLength={80} value={customer.name} onChange={e => setCustomer({ ...customer, name: e.target.value })} placeholder="e.g. Alex" /></label><label className="field-label">Phone number <span>optional</span><input type="tel" maxLength={24} value={customer.phone} onChange={e => setCustomer({ ...customer, phone: e.target.value })} placeholder="For order updates" /></label><label className="field-label">Note for the kitchen <span>optional</span><textarea maxLength={500} value={customer.note} onChange={e => setCustomer({ ...customer, note: e.target.value })} placeholder="Allergies or special requests" rows="3" /></label>{orderError && <p className="form-error">{orderError}</p>}<SlideToOrder amount={money(subtotal)} disabled={placing || !customer.name.trim()} busy={placing} resetKey={orderError} onConfirm={placeOrder} /></form></div>}
    {ordersOpen && <GuestOrdersPanel orders={orders} loading={ordersLoading} error={ordersError} onRefresh={refreshOrders} onClose={() => setOrdersOpen(false)} />}
    {placed && <div className="modal-backdrop" onClick={() => setPlaced(null)}><section className="success-modal" onClick={e => e.stopPropagation()}><span className="success-mark"><Check size={25} /></span><span className="eyebrow">ORDER SENT TO THE KITCHEN</span><h2>Thank you, {customer.name}.</h2><p>Your order <strong>{placed.orderNumber}</strong> is in. We’ll start preparing it shortly.</p><div className="success-receipt"><span>Table {payload.table?.tableNumber || '—'}</span><b>{money(placed.subtotal)}</b></div><button className="checkout-button" onClick={() => { setPlaced(null); setOrdersOpen(true) }}>Track this order <ArrowLeft size={16} /></button></section></div>}
      </>} />
}
