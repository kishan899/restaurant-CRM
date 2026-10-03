import { useEffect, useState } from 'react'
import { getMenuByToken } from '../api/public.api'

export default function usePublicMenu(token) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(Boolean(token))
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    if (!token) {
      setData(null)
      setLoading(false)
      setError('')
      return () => { active = false }
    }

    setLoading(true)
    setError('')
    getMenuByToken(token)
      .then((menu) => { if (active) setData(menu) })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || requestError.message || 'Could not load this menu.')
      })
      .finally(() => { if (active) setLoading(false) })

    return () => { active = false }
  }, [token])

  return { data, loading, error }
}
