import api from './axios'

export const registerPushToken = (token) => api.post('/notifications/token', { token })
export const removePushToken = (token) => api.delete('/notifications/token', { data: { token } })
