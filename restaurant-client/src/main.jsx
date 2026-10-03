import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './order-bill.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { Toaster } from 'react-hot-toast'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: '#1c1f2e', color: '#f1f5f9', border: '1px solid #252836', borderRadius: '10px' },
          success: { iconTheme: { primary: '#10b981', secondary: '#0b0d14' } },
          error:   { iconTheme: { primary: '#ef4444', secondary: '#0b0d14' } },
        }}
      />
    </AuthProvider>
  </StrictMode>,
)
