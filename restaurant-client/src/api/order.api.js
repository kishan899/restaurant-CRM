import api from './axios'

export const getOrders = () => api.get('/orders')
export const getOrderAnalytics = (params) => api.get('/orders/analytics', { params })
export const updateOrderStatus = (id, status) => api.patch(`/orders/${id}/status`, { status })
