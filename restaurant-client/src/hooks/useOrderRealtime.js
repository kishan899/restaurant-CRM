import { useContext } from 'react'
import OrderRealtimeContext from '../context/realtimeContextStore'

export default function useOrderRealtime() {
  return useContext(OrderRealtimeContext)
}
