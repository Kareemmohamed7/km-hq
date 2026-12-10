/* ==========================================================================
   نقطة البداية: بنركّب React في #root وبنفعّل الـ Service Worker (PWA)
   ========================================================================== */
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './styles.css'

// رسم التطبيق
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)

// تسجيل الـ Service Worker عشان التطبيق يتثبّت ويشتغل أسرع
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // لو فشل التسجيل مش مشكلة — التطبيق شغال عادي بدون كاش
    })
  })
}
