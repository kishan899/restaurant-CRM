import { useCallback, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import OrderRealtimeContext from './realtimeContextStore'
import { getOrders, updateOrderStatus } from '../api/order.api'
import { connectOrdersSocket } from '../services/ordersSocket'
import { startOrderBuzzer, stopOrderBuzzer, unlockOrderBuzzer } from '../services/orderBuzzer'
import { subscribeToForegroundPush } from '../services/pushNotifications'

export const OrderRealtimeProvider = ({ children }) => {
  const [connected, setConnected] = useState(false)
  const [incomingOrders, setIncomingOrders] = useState([])
  const [socket, setSocket] = useState(null)
  const knownAlerts = useRef(new Set())
  const knownDatabaseOrders = useRef(null)
  const hasPendingOrders = incomingOrders.length > 0

  const receiveNewOrder = useCallback((order) => {
    if (!order?._id || knownAlerts.current.has(order._id)) return
    knownAlerts.current.add(order._id)
    setIncomingOrders((current) => [...current, order])
    toast.success(`New order ${order.orderNumber}`)
  }, [])

  useEffect(() => {
    if (hasPendingOrders) startOrderBuzzer()
    else stopOrderBuzzer()
    return stopOrderBuzzer
  }, [hasPendingOrders])

  useEffect(() => {
    const unlockAudio = () => { void unlockOrderBuzzer() }
    document.addEventListener('pointerdown', unlockAudio, { once: true })
    const connection = connectOrdersSocket()
    connection.on('connect', () => { setSocket(connection); setConnected(true) })
    connection.on('disconnect', () => setConnected(false))
    connection.on('order:new', receiveNewOrder)
    connection.on('order:updated', (order) => {
      if (order.status !== 'new') {
        setIncomingOrders((current) => current.filter((item) => item._id !== order._id))
      }
    })

    let unsubscribePush
    let disposed = false
    subscribeToForegroundPush(async (payload) => {
      if (payload.data?.type === 'push-test') {
        toast.success('Test push reached this browser.')
        return
      }
      if (payload.data?.type === 'new-order') {
        try {
          const response = await getOrders()
          const order = response.data.data.orders.find((item) => item._id === payload.data.orderId)
          if (order) receiveNewOrder(order)
        } catch {
          toast.error('A new order arrived. Open Orders and refresh to view it.')
        }
      }
    }).then((unsubscribe) => {
      if (disposed) unsubscribe()
      else unsubscribePush = unsubscribe
    }).catch((error) => {
      console.warn('[push-debug] Foreground messaging listener could not start.', {
        code: error.code,
        message: error.message,
      })
    })

    return () => {
      disposed = true
      document.removeEventListener('pointerdown', unlockAudio)
      unsubscribePush?.()
      connection.removeAllListeners()
      connection.disconnect()
    }
  }, [receiveNewOrder])

  useEffect(() => {
    if (connected) return undefined
    let active = true
    const syncOrders = async () => {
      try {
        const response = await getOrders()
        if (!active) return
        const orders = response.data.data.orders
        const currentIds = new Set(orders.map((order) => order._id))
        if (knownDatabaseOrders.current) {
          orders.filter((order) => order.status === 'new' && !knownDatabaseOrders.current.has(order._id)).forEach(receiveNewOrder)
        }
        knownDatabaseOrders.current = currentIds
      } catch {
        // Socket.IO will reconnect automatically; this fallback also retries on its next tick.
      }
    }
    syncOrders()
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') syncOrders()
    }, 30000)
    return () => { active = false; window.clearInterval(timer) }
  }, [connected, receiveNewOrder])

  const acceptOrder = useCallback(async (order) => {
    const response = await updateOrderStatus(order._id, 'preparing')
    const updatedOrder = response.data.data.order
    setIncomingOrders((current) => current.filter((item) => item._id !== order._id))
    return updatedOrder
  }, [])

  const dismissOrder = useCallback((orderId) => {
    setIncomingOrders((current) => current.filter((item) => item._id !== orderId))
  }, [])

  return (
    <OrderRealtimeContext.Provider value={{ socket, connected, incomingOrders, acceptOrder, dismissOrder, receiveNewOrder }}>
      {children}
    </OrderRealtimeContext.Provider>
  )
}
