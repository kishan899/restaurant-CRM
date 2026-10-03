import { useCallback, useEffect, useState } from 'react'
import { getGuestOrders } from '../api/public.api'

export default function useGuestOrders(restaurantId) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(Boolean(restaurantId))
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    if (!restaurantId) return
    try {
      const result = await getGuestOrders(restaurantId)
      setOrders(result)
      setError('')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load your orders.')
    } finally {
      setLoading(false)
    }
  }, [restaurantId])

  useEffect(() => {
    if (!restaurantId) return undefined
    refresh()
    const interval = window.setInterval(refresh, 15000)
    return () => window.clearInterval(interval)
  }, [restaurantId, refresh])

  return { orders, loading, error, refresh }
}
