import { useEffect, useState } from 'react'
import { Clock3, Minus, Plus, X } from 'lucide-react'

const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value)

export default function ProductSheet({ item, cart, offline, onClose, onAdd }) {
  const portions = ['half', 'full'].filter(size => item.portionPrices?.[size] != null)
  const [portion, setPortion] = useState(portions[0] || null)
  const [quantity, setQuantity] = useState(1)
  const price = portion ? item.portionPrices[portion] : item.price
  const inCart = cart[`${item._id}:${portion || 'single'}`] || 0
  const remaining = 30 - inCart

  useEffect(() => {
    const onKeyDown = event => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return <div className="product-sheet-backdrop" onClick={onClose}>
    <section className="product-sheet" role="dialog" aria-modal="true" aria-labelledby="product-sheet-title" onClick={event => event.stopPropagation()}>
      <div className="product-sheet-handle" />
      <button className="product-sheet-close" onClick={onClose} aria-label="Close item details"><X size={18} /></button>
      {item.image?.url && <img className="product-sheet-image" src={item.image.url} alt={item.name} />}
      <div className="product-sheet-body">
        <span className={`product-sheet-diet ${item.isVeg ? 'veg' : 'nonveg'}`}>{item.isVeg ? 'Vegetarian' : 'Non-vegetarian'}</span>
        <h2 id="product-sheet-title">{item.name}</h2>
        {item.description && <p className="product-sheet-description">{item.description}</p>}
        {item.prepTime && <p className="product-sheet-time"><Clock3 size={14} /> Around {item.prepTime} min</p>}
        {portions.length > 0 && <div className="product-sheet-portions"><h3>Choose portion</h3><div className="product-sheet-options">{portions.map(size => <button key={size} className={`product-sheet-option${portion === size ? ' selected' : ''}`} onClick={() => setPortion(size)} aria-pressed={portion === size}><span>{size === 'half' ? 'Half' : 'Full'}</span><strong>{money(item.portionPrices[size])}</strong></button>)}</div></div>}
        <div className="product-sheet-actions"><div className="product-sheet-stepper"><button onClick={() => setQuantity(value => Math.max(1, value - 1))} disabled={offline || quantity === 1 || remaining === 0} aria-label="Decrease quantity"><Minus size={16} /></button><span>{remaining ? Math.min(quantity, remaining) : 0}</span><button onClick={() => setQuantity(value => Math.min(remaining, value + 1))} disabled={offline || quantity >= remaining} aria-label="Increase quantity"><Plus size={16} /></button></div><button className="product-sheet-add" disabled={offline || remaining === 0} onClick={() => { onAdd(item, portion, Math.min(quantity, remaining)); onClose() }}>{offline ? 'Ordering paused' : remaining ? 'Add to order' : 'Maximum in order'} <strong>{!offline && remaining ? money(price * Math.min(quantity, remaining)) : ''}</strong></button></div>
      </div>
    </section>
  </div>
}
