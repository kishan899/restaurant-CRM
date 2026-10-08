import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import { useState } from 'react'
import './responsive-layout.css'
import { OrderRealtimeProvider } from '../../context/OrderRealtimeContext'
import OrderAlertCenter from '../restaurant/OrderAlertCenter'

export default function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <OrderRealtimeProvider>
      <div className="dashboard-frame flex h-[100dvh] overflow-hidden" style={{ backgroundColor: 'var(--color-bg)' }}>
        <Sidebar collapsed={collapsed} />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <Topbar onToggle={() => setCollapsed(p => !p)} collapsed={collapsed} />
          <main className="dashboard-content min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-4 pb-24 sm:px-4 sm:py-5 lg:p-6">
            <Outlet />
          </main>
        </div>
        <Sidebar.MobileNav />
      </div>
      <OrderAlertCenter />
    </OrderRealtimeProvider>
  )
}
