import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ArrowLeft, Check, Clock3, Leaf, Minus, Moon, Plus, Search, ShoppingBag, Sun, X } from 'lucide-react'
import { getMenuTheme } from './themes'
import usePublicMenu from './hooks/usePublicMenu'
import usePlaceOrder from './hooks/usePlaceOrder'
import useGuestOrders from './hooks/useGuestOrders'
import GuestOrdersPanel from './components/GuestOrdersPanel'
import SlideToOrder from './components/SlideToOrder'

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value || 0)
const flatten = (nodes = []) => nodes.flatMap((node) => [node, ...flatten(node.children || [])])

function FoodCard({ item, quantity, onUpdate, offline }) {
  return <article className="food-card" key={item._id}>
    <div className="food-image-wrap">{item.image?.url ? <img className="food-image" src={item.image.url} alt={item.name} loading="lazy" /> : <div className="food-placeholder"><span>{item.isVeg ? '🌿' : '✦'}</span></div>}<span className={`diet-mark ${item.isVeg ? 'veg' : 'nonveg'}`} aria-label={item.isVeg ? 'Vegetarian' : 'Non vegetarian'}><i /></span>{item.prepTime && <span className="prep-badge"><Clock3 size={12} /> {item.prepTime} min</span>}</div>
    <div className="food-copy"><div className="food-title-row"><h3>{item.name}</h3><strong>{money(item.price)}</strong></div><p>{item.description || (item.isVeg ? 'Fresh ingredients, thoughtfully prepared.' : 'A house favourite, prepared fresh to order.')}</p><div className="food-bottom"><span className={`diet-label ${item.isVeg ? 'veg-text' : 'nonveg-text'}`}><Leaf size={13} /> {item.isVeg ? 'Vegetarian' : 'Chef’s special'}</span>{offline ? <span className="offline-order-hint">Orders paused</span> : quantity ? <div className="quantity-control"><button onClick={() => onUpdate(item._id, -1)} aria-label="Remove one"><Minus size={15} /></button><span>{quantity}</span><button onClick={() => onUpdate(item._id, 1)} aria-label="Add one"><Plus size={15} /></button></div> : <button className="add-button" onClick={() => onUpdate(item._id, 1)}><Plus size={15} /> Add</button>}</div></div>
  </article>
}

export default function App() {
  const { token } = useParams()
  const { data: payload, loading, error } = usePublicMenu(token)
  const { placeOrder: sendOrder, placing, error: orderError } = usePlaceOrder()
  const [cart, setCart] = useState({})
  const [active, setActive] = useState('all')
  const [search, setSearch] = useState('')
  const [cartOpen, setCartOpen] = useState(false)
  const [ordersOpen, setOrdersOpen] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [customer, setCustomer] = useState({ name: '', phone: '', note: '' })
  const [placed, setPlaced] = useState(null)
  const [themeMode, setThemeMode] = useState(() => localStorage.getItem('menu-mode') || 'light')

  useEffect(() => {
    setActive('all')
    setSearch('')
    setCart({})
  }, [token])

  const parentCategories = payload?.menu || []
  const allCategories = useMemo(() => flatten(parentCategories), [parentCategories])
  const allItems = useMemo(() => allCategories.flatMap(cat => cat.items || []), [allCategories])
  const searchable = search.trim().toLowerCase()
  const matchesSearch = (item) => `${item.name} ${item.description || ''}`.toLowerCase().includes(searchable)
  const visibleParents = active === 'all' ? parentCategories : parentCategories.filter(category => category._id === active)
  const visibleItemCount = visibleParents.reduce((count, category) => count + flatten([category]).reduce((subtotal, node) => subtotal + (node.items || []).filter(matchesSearch).length, 0), 0)
  const cartItems = allItems.filter(item => cart[item._id])
  const count = Object.values(cart).reduce((sum, qty) => sum + qty, 0)
  const subtotal = cartItems.reduce((sum, item) => sum + item.price * cart[item._id], 0)
  const restaurant = payload?.restaurant
  const { orders, loading: ordersLoading, error: ordersError, refresh: refreshOrders } = useGuestOrders(restaurant?._id)
  const theme = restaurant?.menuTheme || 'bistro'
  const MenuTheme = getMenuTheme(theme)
  const updateQty = (id, delta) => setCart(current => {
    const next = { ...current }, qty = (next[id] || 0) + delta
    if (qty <= 0) delete next[id]; else next[id] = qty
    return next
  })

  const renderCategory = (category, depth = 0) => {
    const items = (category.items || []).filter(matchesSearch)
    const children = (category.children || []).map(child => renderCategory(child, depth + 1)).filter(Boolean)
    if (!items.length && !children.length) return null
    return <section className={`menu-category-section${depth ? ' subcategory-section' : ''}`} key={category._id}>
      <div className="menu-section-heading"><h2 className={depth ? 'subcategory-title' : ''}>{category.name}</h2></div>
      {items.length > 0 && <div className="item-grid">{items.map(item => <FoodCard key={item._id} item={item} quantity={cart[item._id] || 0} onUpdate={updateQty} offline={!restaurant?.isAcceptingOrders} />)}</div>}
      {children}
    </section>
  }

  useEffect(() => { localStorage.setItem('menu-mode', themeMode) }, [themeMode])

  async function placeOrder() {
    if (!customer.name.trim() || placing) return
    try {
      const order = await sendOrder({ restaurantId: restaurant._id, tableToken: token, customerName: customer.name, customerPhone: customer.phone, note: customer.note, items: cartItems.map(item => ({ menuItemId: item._id, quantity: cart[item._id] })) })
      await refreshOrders()
      setPlaced(order); setCart({}); setCheckoutOpen(false); setCartOpen(false)
    } catch { /* The order hook exposes the API error beside the checkout form. */ }
  }

  if (loading) return <main className="loading-screen"><div className="loader-mark"><img src="/DineDesk.png" alt="DineDesk" /></div><span>Setting the table…</span></main>

  if (!token) return <main className="state-screen"><div className="state-card"><span className="eyebrow">YOUR TABLE IS WAITING</span><h1>Scan the QR to see the menu.</h1><p>Use the QR code on your table to open this restaurant’s menu and place an order.</p><span className="brand-small"><img src="/DineDesk.png" alt="" /> served with care</span></div></main>

  if (error && !payload) return <main className="state-screen"><div className="state-card"><span className="eyebrow">MENU UNAVAILABLE</span><h1>We couldn't find this table.</h1><p>{error}</p><span className="brand-small"><img src="/DineDesk.png" alt="" /> served with care</span></div></main>

  return <MenuTheme mode={themeMode}
      header={<header className="topbar"><a className="brand-lockup" href="#top"><span className="brand-icon"><img src="/DineDesk.png" alt="DineDesk" /></span><span>{restaurant.name}</span></a><div className="top-actions"><span className={`restaurant-availability-chip${restaurant.isAcceptingOrders ? ' is-online' : ' is-offline'}`}><i />{restaurant.isAcceptingOrders ? 'Taking orders' : 'Offline'}</span><span className="table-chip"><span className="live-dot" /> Table {payload.table?.tableNumber || 'Menu'}</span><button className="orders-button" onClick={() => setOrdersOpen(true)}><ShoppingBag size={15} /><span>My orders</span>{orders.length > 0 && <b>{orders.length}</b>}</button><button className="icon-button" onClick={() => setThemeMode(mode => mode === 'light' ? 'dark' : 'light')} aria-label="Toggle color mode">{themeMode === 'light' ? <Moon size={18} /> : <Sun size={18} />}</button></div></header>}
      hero={<section className="hero" style={restaurant.coverImage?.url ? { backgroundImage: `linear-gradient(90deg,rgba(18,24,22,.82),rgba(18,24,22,.24)),url(${restaurant.coverImage.url})` } : undefined}>
        <div className="hero-content"><span className="eyebrow hero-eyebrow">{restaurant.cuisineType?.join(' · ') || 'MADE FRESH, SERVED WITH CARE'}</span><h1>{restaurant.name}</h1><p>{restaurant.description || 'A little something delicious is waiting for you.'}</p><div className="hero-meta"><span><Clock3 size={15} /> Made fresh to order</span><span className="hero-separator" /> <span>{payload.table ? `You're at table ${payload.table.tableNumber}` : 'Explore our menu'}</span></div>{!restaurant.isAcceptingOrders && <p className="offline-menu-notice" role="status">This restaurant is currently offline. You can browse the menu, but ordering is paused.</p>}</div>
        {restaurant.logo?.url && <img className="restaurant-logo" src={restaurant.logo.url} alt={`${restaurant.name} logo`} />}
      </section>}
      toolbar={<div className="menu-toolbar">
        <div>
          <span className="eyebrow">THE MENU</span><h2>Find your favourite</h2>
        </div>
        <label className="search-box">
          <Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search the menu" />
        </label>
      </div>}
      navigation={<nav className="category-nav" aria-label="Menu categories">
        <button className={active === 'all' ? 'category-tab selected' : 'category-tab'} onClick={() => setActive('all')}>All items <span>{allItems.length}</span></button>
        {parentCategories.map(category => <button key={category._id} className={active === category._id ? 'category-tab selected' : 'category-tab'} onClick={() => setActive(category._id)}>{category.name}<span>{flatten([category]).reduce((count, node) => count + (node.items?.length || 0), 0)}</span></button>)}</nav>}
      content={visibleItemCount ? visibleParents.map(category => renderCategory(category)) : <div className="empty-menu"><span className="empty-icon"><Search size={21} /></span><h3>No dishes found</h3><p>Try another search or menu category.</p></div>}
      footer={<footer className="menu-footer">
        <span className="brand-small"><img src="/DineDesk.png" alt="DineDesk" /> {restaurant.name}</span>
        <span>Freshly prepared · Made for sharing</span>
      </footer>}
      overlays={<>

    {count > 0 && restaurant.isAcceptingOrders && <button className="cart-fab" onClick={() => setCartOpen(true)}><span className="cart-fab-icon"><ShoppingBag size={18} /><i>{count}</i></span><span>View your order</span><strong>{money(subtotal)}</strong></button>}
    {cartOpen && <div className="drawer-backdrop" onClick={() => setCartOpen(false)}><aside className="cart-drawer" onClick={e => e.stopPropagation()}><div className="drawer-head"><div><span className="eyebrow">YOUR TABLE</span><h2>Your order <span className="count-soft">({count})</span></h2></div><button className="icon-button" onClick={() => setCartOpen(false)}><X size={19} /></button></div>{cartItems.length ? <><div className="drawer-items">{cartItems.map(item => <div className="cart-line" key={item._id}><div className="cart-line-image">{item.image?.url ? <img src={item.image.url} alt="" /> : <span>{item.isVeg ? '🌿' : '✦'}</span>}</div><div className="cart-line-copy"><strong>{item.name}</strong><span>{money(item.price)} each</span><div className="quantity-control small"><button onClick={() => updateQty(item._id, -1)}><Minus size={13} /></button><span>{cart[item._id]}</span><button onClick={() => updateQty(item._id, 1)}><Plus size={13} /></button></div></div><b>{money(item.price * cart[item._id])}</b></div>)}</div><div className="drawer-total"><div><span>Subtotal</span><b>{money(subtotal)}</b></div><small>Taxes, if applicable, are handled at the restaurant.</small><button className="checkout-button" onClick={() => setCheckoutOpen(true)}>Continue to details <span>{money(subtotal)}</span></button></div></> : <p className="empty-cart">Your order is empty. Add a dish you love.</p>}</aside></div>}
    {checkoutOpen && <div className="modal-backdrop" onClick={() => setCheckoutOpen(false)}><form className="checkout-modal" onSubmit={event => event.preventDefault()} onClick={e => e.stopPropagation()}><div className="drawer-head"><div><span className="eyebrow">ALMOST THERE</span><h2>Your details</h2></div><button type="button" className="icon-button" onClick={() => setCheckoutOpen(false)}><X size={19} /></button></div><p className="checkout-intro">We'll send your order straight to the kitchen at table {payload.table?.tableNumber || '—'}.</p><label className="field-label">Your name<input autoFocus required maxLength={80} value={customer.name} onChange={e => setCustomer({ ...customer, name: e.target.value })} placeholder="e.g. Alex" /></label><label className="field-label">Phone number <span>optional</span><input type="tel" maxLength={24} value={customer.phone} onChange={e => setCustomer({ ...customer, phone: e.target.value })} placeholder="For order updates" /></label><label className="field-label">Note for the kitchen <span>optional</span><textarea maxLength={500} value={customer.note} onChange={e => setCustomer({ ...customer, note: e.target.value })} placeholder="Allergies or special requests" rows="3" /></label>{orderError && <p className="form-error">{orderError}</p>}<SlideToOrder amount={money(subtotal)} disabled={placing || !customer.name.trim()} busy={placing} resetKey={orderError} onConfirm={placeOrder} /></form></div>}
    {ordersOpen && <GuestOrdersPanel orders={orders} loading={ordersLoading} error={ordersError} onRefresh={refreshOrders} onClose={() => setOrdersOpen(false)} />}
    {placed && <div className="modal-backdrop" onClick={() => setPlaced(null)}><section className="success-modal" onClick={e => e.stopPropagation()}><span className="success-mark"><Check size={25} /></span><span className="eyebrow">ORDER SENT TO THE KITCHEN</span><h2>Thank you, {customer.name}.</h2><p>Your order <strong>{placed.orderNumber}</strong> is in. We’ll start preparing it shortly.</p><div className="success-receipt"><span>Table {payload.table?.tableNumber || '—'}</span><b>{money(placed.subtotal)}</b></div><button className="checkout-button" onClick={() => { setPlaced(null); setOrdersOpen(true) }}>Track this order <ArrowLeft size={16} /></button></section></div>}
      </>} />
}
