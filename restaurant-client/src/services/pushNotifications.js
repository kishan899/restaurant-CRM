import { registerPushToken } from '../api/notification.api'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

const requiredFirebaseVariables = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_VAPID_KEY',
]
const missingFirebaseVariables = requiredFirebaseVariables.filter((key) => !import.meta.env[key])
const hasFirebaseConfig = missingFirebaseVariables.length === 0
const isAppleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const isInstalledApp = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true

const ensureFirebaseConfig = () => {
  if (!hasFirebaseConfig) throw new Error(`Missing Firebase settings: ${missingFirebaseVariables.join(', ')}. Add them to restaurant-client/.env, then restart or rebuild the app.`)
}

const getFirebaseMessaging = async () => {
  ensureFirebaseConfig()
  if (!window.isSecureContext) throw new Error('Push notifications require HTTPS on the deployed CRM site.')
  if (!('Notification' in window) || !('serviceWorker' in navigator)) {
    throw new Error('Push notifications are not supported by this browser.')
  }

  const [appModule, messagingModule] = await Promise.all([import('firebase/app'), import('firebase/messaging')])
  const supported = await messagingModule.isSupported()
  if (!supported) {
    if (isAppleMobile) {
      throw new Error('This iPhone or iPad browser cannot use the current push setup. Web Push requires iOS 16.4 or later and DineDesk opened from its Home Screen icon.')
    }
    throw new Error('Push notifications are not supported by this browser.')
  }

  const app = appModule.getApps()[0] || appModule.initializeApp(firebaseConfig)
  return { messaging: messagingModule.getMessaging(app), messagingModule }
}

export const enablePushNotifications = async () => {
  ensureFirebaseConfig()
  if (!('Notification' in window) || !('serviceWorker' in navigator)) throw new Error('Push notifications are not supported by this browser.')
  if (isAppleMobile && !isInstalledApp) {
    throw new Error('On iPhone or iPad, open DineDesk in Safari, tap Share, choose Add to Home Screen, then open the DineDesk icon and enable notifications.')
  }
  const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()
  if (permission !== 'granted') throw new Error('Allow notifications in your browser to receive new order alerts.')
  const { messaging, messagingModule } = await getFirebaseMessaging()

  const workerConfig = encodeURIComponent(JSON.stringify(firebaseConfig))
  const registration = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?config=${workerConfig}`, { scope: '/' })
  await navigator.serviceWorker.ready
  const token = await messagingModule.getToken(messaging, {
    vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: registration,
  })
  if (!token) throw new Error('Could not register this device for push notifications.')
  await registerPushToken(token)
  return token
}

export const subscribeToForegroundPush = async (onNotification) => {
  const { messaging, messagingModule } = await getFirebaseMessaging()
  return messagingModule.onMessage(messaging, onNotification)
}
