import { useState } from 'react'
import { submitPublicOrder } from '../api/public.api'

export default function usePlaceOrder() {
  const [placing, setPlacing] = useState(false)
  const [error, setError] = useState('')

  const placeOrder = async (order) => {
    setPlacing(true)
    setError('')
    try {
      return await submitPublicOrder(order)
    } catch (requestError) {
      const message = requestError.response?.data?.message || requestError.message || 'Could not place your order.'
      setError(message)
      throw requestError
    } finally {
      setPlacing(false)
    }
  }

  return { placeOrder, placing, error }
}
