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

const ensureFirebaseConfig = () => {
  if (!hasFirebaseConfig) throw new Error(`Missing Firebase settings: ${missingFirebaseVariables.join(', ')}. Add them to restaurant-client/.env, then restart or rebuild the app.`)
}

const getFirebaseMessaging = async () => {
  ensureFirebaseConfig()
  if (!('Notification' in window) || !('serviceWorker' in navigator)) {
    throw new Error('Push notifications are not supported by this browser.')
  }

  const [appModule, messagingModule] = await Promise.all([import('firebase/app'), import('firebase/messaging')])
  if (!(await messagingModule.isSupported())) throw new Error('Push notifications are not supported by this browser.')

  const app = appModule.getApps()[0] || appModule.initializeApp(firebaseConfig)
  return { messaging: messagingModule.getMessaging(app), messagingModule }
}

export const enablePushNotifications = async () => {
  ensureFirebaseConfig()
  if (!('Notification' in window) || !('serviceWorker' in navigator)) throw new Error('Push notifications are not supported by this browser.')
  const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()
  if (permission !== 'granted') throw new Error('Allow notifications in your browser to receive new order alerts.')
  const { messaging, messagingModule } = await getFirebaseMessaging()

  const workerConfig = encodeURIComponent(JSON.stringify(firebaseConfig))
  const registration = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?config=${workerConfig}`, { scope: '/' })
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
