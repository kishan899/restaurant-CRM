import { useEffect, useState } from 'react'
import { getMenuByToken, getOnlineMenu } from '../api/public.api'

export default function usePublicMenu(token, onlineRestaurantId) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(Boolean(token || onlineRestaurantId))
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    if (!token && !onlineRestaurantId) {
      setData(null)
      setLoading(false)
      setError('')
      return () => { active = false }
    }

    setLoading(true)
    setData(null)
    setError('')
    const menuRequest = onlineRestaurantId ? getOnlineMenu(onlineRestaurantId) : getMenuByToken(token)
    menuRequest
      .then((menu) => { if (active) setData(menu) })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || requestError.message || 'Could not load this menu.')
      })
      .finally(() => { if (active) setLoading(false) })

    return () => { active = false }
  }, [token, onlineRestaurantId])

  return { data, loading, error }
}
