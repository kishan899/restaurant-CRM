import api from './axios'
import getGuestSessionId from '../utils/guestSession'

export const getMenuByToken = async (token) => {
  const response = await api.get(`/public/menu/${encodeURIComponent(token)}`)
  return response.data.data
}

export const getOnlineMenu = async (restaurantId) => {
  const response = await api.get(`/public/restaurants/${encodeURIComponent(restaurantId)}/menu`)
  return response.data.data
}

export const getGuestAddresses = async (restaurantId) => {
  const response = await api.get(`/guest-addresses/${encodeURIComponent(restaurantId)}`, { headers: { 'X-Guest-Session': getGuestSessionId() } })
  return response.data.data.addresses
}

export const createGuestAddress = async (restaurantId, address) => {
  const response = await api.post(`/guest-addresses/${encodeURIComponent(restaurantId)}`, address, { headers: { 'X-Guest-Session': getGuestSessionId() } })
  return response.data.data.address
}

export const deleteGuestAddress = async (restaurantId, addressId) => {
  await api.delete(`/guest-addresses/${encodeURIComponent(restaurantId)}/${encodeURIComponent(addressId)}`, {
    headers: { 'X-Guest-Session': getGuestSessionId() },
  })
}

export const getAddressForPin = async (restaurantId, pin, signal) => {
  const response = await api.get(`/guest-addresses/${encodeURIComponent(restaurantId)}/reverse`, {
    params: pin,
    headers: { 'X-Guest-Session': getGuestSessionId() },
    signal,
  })
  return response.data.data.address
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
