import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
})

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// On 401 — clear storage and redirect to login
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const requestUrl = error.config?.url || ''
    const isPublicAuthRequest = /\/auth\/(login|register|forgot-password|reset-password)(\?|$)/.test(requestUrl)
    if (error.response?.status === 401 && error.config?.headers?.Authorization && !isPublicAuthRequest) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api
