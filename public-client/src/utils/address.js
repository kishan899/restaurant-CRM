export const addressText = address => [
  address?.line1,
  address?.mapAddress || [address?.area, address?.city, [address?.state, address?.postalCode].filter(Boolean).join(' '), address?.landmark].filter(Boolean).join(', '),
].filter(Boolean).join(', ')
