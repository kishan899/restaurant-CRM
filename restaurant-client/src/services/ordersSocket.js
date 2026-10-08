import { io } from 'socket.io-client'

export const connectOrdersSocket = () => {
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1'
  const socketUrl = import.meta.env.VITE_SOCKET_URL || apiUrl.replace(/\/api\/v\d+\/?$/, '')
  return io(socketUrl, {
    auth: { token: localStorage.getItem('token') },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10000,
    timeout: 10000,
  })
}
