import api from './axios'
import getGuestSessionId from '../utils/guestSession'

export const getMenuByToken = async (token) => {
  const response = await api.get(`/public/menu/${encodeURIComponent(token)}`)
  return response.data.data
}

export const submitPublicOrder = async (order) => {
  const response = await api.post('/orders/public', { ...order, guestSessionId: getGuestSessionId() })
  return response.data.data.order
}

export const getGuestOrders = async (restaurantId) => {
  const response = await api.get('/orders/guest', {
    params: { restaurantId },
    headers: { 'X-Guest-Session': getGuestSessionId() },
  })
  return response.data.data.orders
}
