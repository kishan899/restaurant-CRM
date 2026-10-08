import api from './axios'

export const registerPushToken = (token) => api.post('/notifications/token', { token })
export const removePushToken = (token) => api.delete('/notifications/token', { data: { token } })
export const getPushStatus = () => api.get('/notifications/status')
export const sendPushTest = () => api.post('/notifications/test')
