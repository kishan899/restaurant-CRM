import React, { Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import App from './App.jsx'
const AddressPage = lazy(() => import('./pages/AddressPage.jsx'))
import './guest-orders.css'
import './slide-to-order.css'
import './brand.css'
import './style.css'
import './themes/themes.css'
import './product-sheet.css'
import './address.css'

createRoot(
    document.getElementById('root')).render(
        <React.StrictMode>
            <BrowserRouter>
                <Routes>
                    <Route path="/menu/:token" element={<App />} />
                    <Route path="/online/:restaurantId" element={<App />}>
                        <Route path="address/new" element={<Suspense fallback={<div className="loading-screen">Loading map…</div>}><AddressPage /></Suspense>} />
                    </Route>
                    <Route path="*" element={<App />} />
                </Routes>
            </BrowserRouter>
        </React.StrictMode>
    )
