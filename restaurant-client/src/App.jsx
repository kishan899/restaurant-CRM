import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import DashboardLayout from './components/layout/DashboardLayout'
import LoginPage         from './pages/auth/LoginPage'
import RegisterPage      from './pages/auth/RegisterPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import ResetPasswordPage from './pages/auth/ResetPasswordPage'
import DashboardHome     from './pages/dashboard/DashboardHome'
import RestaurantProfile from './pages/dashboard/RestaurantProfile'
import CategoriesPage    from './pages/dashboard/CategoriesPage'
import MenuItemsPage     from './pages/dashboard/MenuItemsPage'
import TablesPage        from './pages/dashboard/TablesPage'
import OrdersPage        from './pages/dashboard/OrdersPage'
import MenuThemePage     from './pages/dashboard/MenuThemePage'
import Spinner from './components/ui/Spinner'

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex h-screen items-center justify-center"><Spinner size="lg" /></div>
  return user ? children : <Navigate to="/login" replace />
}

const GuestRoute = ({ children }) => {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex h-screen items-center justify-center"><Spinner size="lg" /></div>
  return !user ? children : <Navigate to="/dashboard" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Guest routes */}
        <Route path="/login"    element={<GuestRoute><LoginPage /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
        <Route path="/forgot-password" element={<GuestRoute><ForgotPasswordPage /></GuestRoute>} />
        <Route path="/reset-password/:token" element={<GuestRoute><ResetPasswordPage /></GuestRoute>} />
        {/* Protected dashboard */}
        <Route path="/dashboard" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route index                         element={<DashboardHome />} />
          <Route path="restaurant"             element={<RestaurantProfile />} />
          <Route path="menu/categories"        element={<CategoriesPage />} />
          <Route path="menu/categories/:id/items" element={<MenuItemsPage />} />
          <Route path="tables"                 element={<TablesPage />} />
          <Route path="orders"                 element={<OrdersPage />} />
          <Route path="menu-appearance"        element={<MenuThemePage />} />
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
