import { useState } from 'react'
import { MapPin, Trash2, X } from 'lucide-react'
import SlideToOrder from './SlideToOrder'
import { addressText } from '../utils/address'

const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value || 0)

export default function CheckoutModal({ table, customer, onCustomerChange, orderType, onOrderTypeChange, addresses, addressError, selectedAddressId, onSelectAddress, onAddAddress, onDeleteAddress, onClose, onPlaceOrder, orderError, placing, subtotal }) {
  const [confirmDeleteId, setConfirmDeleteId] = useState('')
  const [deletingId, setDeletingId] = useState('')
  const online = !table
  const delivery = online && orderType === 'delivery'
  const canSubmit = customer.name.trim() && (!delivery || (customer.phone.trim() && addresses.some(address => address._id === selectedAddressId))) && !placing && !deletingId

  const removeAddress = async addressId => {
    setDeletingId(addressId)
    try {
      await onDeleteAddress(addressId)
      setConfirmDeleteId('')
    } catch { /* The checkout shows the API error next to saved addresses. */ }
    finally { setDeletingId('') }
  }

  return <div className="modal-backdrop" onClick={onClose}><form className="checkout-modal" onSubmit={event => event.preventDefault()} onClick={event => event.stopPropagation()}>
    <div className="drawer-head"><div><span className="eyebrow">ALMOST THERE</span><h2>Your details</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Close checkout"><X size={19} /></button></div>
    {online ? <><p className="checkout-intro">How would you like to receive your order?</p><div className="fulfilment-options">{[['takeaway', 'Takeaway', 'Pick up at the restaurant'], ['delivery', 'Delivery', 'Send it to your address']].map(([value, title, hint]) => <button type="button" key={value} className={orderType === value ? 'selected' : ''} onClick={() => onOrderTypeChange(value)}><strong>{title}</strong><span>{hint}</span></button>)}</div></> : <p className="checkout-intro">Your order goes straight to the kitchen at table {table.tableNumber}.</p>}
    {delivery && <section className="saved-addresses">
      <div className="saved-addresses-head"><strong>Delivery address</strong><button type="button" onClick={onAddAddress}>+ Add new</button></div>
      {addressError && <p className="form-error" role="alert">{addressError}</p>}
      {addresses.length ? addresses.map(address => <div className="address-row" key={address._id}>
        <button type="button" className={selectedAddressId === address._id ? 'address-option selected' : 'address-option'} onClick={() => onSelectAddress(address._id)} disabled={Boolean(deletingId)}><MapPin size={18} /><span><strong>{address.label}</strong><small>{addressText(address)}</small></span></button>
        <button type="button" className="address-delete" aria-label={`Delete ${address.label} address`} onClick={() => setConfirmDeleteId(address._id)} disabled={Boolean(deletingId)}><Trash2 size={16} /></button>
        {confirmDeleteId === address._id && <div className="address-delete-confirm"><span>Delete this address?</span><button type="button" onClick={() => setConfirmDeleteId('')} disabled={Boolean(deletingId)}>Cancel</button><button type="button" className="danger" onClick={() => removeAddress(address._id)} disabled={Boolean(deletingId)}>{deletingId === address._id ? 'Deleting…' : 'Delete'}</button></div>}
      </div>) : <p className="checkout-intro">Add an address to continue with delivery.</p>}
    </section>}
    <label className="field-label">Your name<input autoFocus required maxLength={80} value={customer.name} onChange={event => onCustomerChange({ ...customer, name: event.target.value })} placeholder="e.g. Alex" /></label>
    <label className="field-label">Phone number <span>{delivery ? 'required for delivery' : 'optional'}</span><input type="tel" required={delivery} maxLength={24} value={customer.phone} onChange={event => onCustomerChange({ ...customer, phone: event.target.value })} placeholder="For order updates" /></label>
    <label className="field-label">Note for the kitchen <span>optional</span><textarea maxLength={500} value={customer.note} onChange={event => onCustomerChange({ ...customer, note: event.target.value })} placeholder="Allergies or special requests" rows="3" /></label>
    {orderError && <p className="form-error" role="alert">{orderError}</p>}
    <SlideToOrder amount={money(subtotal)} disabled={!canSubmit} busy={placing} resetKey={orderError} onConfirm={onPlaceOrder} />
  </form></div>
}
