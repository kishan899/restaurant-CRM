/* FCM compat worker; closed-site sound follows the browser and operating system. */
importScripts('https://www.gstatic.com/firebasejs/13.0.0/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/13.0.0/firebase-messaging-compat.js')

const configText = new URL(self.location.href).searchParams.get('config')
if (configText) {
  firebase.initializeApp(JSON.parse(configText))
  const messaging = firebase.messaging()
  messaging.onBackgroundMessage((payload) => {
    const notification = payload.notification || {}
    const data = payload.data || {}
    console.info('[push-debug] Background push received.', { type: data.type || 'notification', orderId: data.orderId || null })
    const title = notification.title || `New order ${data.orderNumber || ''}`.trim()
    return self.registration.showNotification(title, {
      body: notification.body || 'A new order is waiting for you.',
      icon: notification.icon || '/DineDesk.png',
      badge: notification.badge || '/DineDesk.png',
      tag: notification.tag || `new-order-${data.orderId || Date.now()}`,
      requireInteraction: true,
      vibrate: [250, 120, 250, 120, 450],
      data: { url: data.link || '/dashboard/orders' },
    })
  })
}

self.addEventListener('notificationclick', (event) => {
  console.info('[push-debug] Background notification clicked.')
  event.notification.close()
  const targetUrl = new URL(event.notification.data?.url || '/dashboard/orders', self.location.origin).href
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
    const existing = clients.find((client) => client.url.startsWith(self.location.origin))
    if (existing) return existing.navigate(targetUrl).then(() => existing.focus())
    return self.clients.openWindow(targetUrl)
  }))
})
