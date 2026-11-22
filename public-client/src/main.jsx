import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import App from './App.jsx'
import './guest-orders.css'
import './slide-to-order.css'
import './brand.css'
import './style.css'
import './themes/themes.css'
import './product-sheet.css'

createRoot(
    document.getElementById('root')).render(
        <React.StrictMode>
            <BrowserRouter>
                <Routes>
                    <Route path="/menu/:token" element={<App />} />
                    <Route path="*" element={<App />} />
                </Routes>
            </BrowserRouter>
        </React.StrictMode>
    )
