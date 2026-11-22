export const orderFulfilmentLabel = order => {
  if (order.orderType === 'delivery') return 'Online delivery'
  if (order.orderType === 'takeaway') return 'Online takeaway'
  return order.tableNumber ? `Table ${order.tableNumber}` : 'Walk-in'
}

export const deliveryAddressText = address => [
  address?.line1,
  address?.mapAddress || [address?.area, address?.city, [address?.state, address?.postalCode].filter(Boolean).join(' '), address?.landmark].filter(Boolean).join(', '),
].filter(Boolean).join(', ')

export const deliveryDirectionsUrl = address => {
  if (!Number.isFinite(address?.latitude) || !Number.isFinite(address?.longitude)) return ''
  const destination = `${address.latitude},${address.longitude}`
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`
}
