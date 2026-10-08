import { getPushStatus as fetchPushStatus, registerPushToken } from '../api/notification.api'

const debugPush = (event, details = {}) => console.info(`[push-debug] ${event}`, details)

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
  debugPush('checking browser support', { secureContext: window.isSecureContext, permission: typeof Notification === 'undefined' ? 'unsupported' : Notification.permission })
  if (!window.isSecureContext) throw new Error('Push notifications require HTTPS on the deployed CRM site.')
  if (!('Notification' in window) || !('serviceWorker' in navigator)) {
    throw new Error('Push notifications are not supported by this browser.')
  }

  const [appModule, messagingModule] = await Promise.all([import('firebase/app'), import('firebase/messaging')])
  const supported = await messagingModule.isSupported()
  debugPush('Firebase messaging support check', { supported })
  if (!supported) throw new Error('Push notifications are not supported by this browser.')

  const app = appModule.getApps()[0] || appModule.initializeApp(firebaseConfig)
  return { messaging: messagingModule.getMessaging(app), messagingModule }
}

export const enablePushNotifications = async () => {
  debugPush('enable requested', {
    secureContext: window.isSecureContext,
    configured: hasFirebaseConfig,
    missingVariables: missingFirebaseVariables,
    permission: 'Notification' in window ? Notification.permission : 'unsupported',
  })
  ensureFirebaseConfig()
  if (!('Notification' in window) || !('serviceWorker' in navigator)) throw new Error('Push notifications are not supported by this browser.')
  const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()
  if (permission !== 'granted') throw new Error('Allow notifications in your browser to receive new order alerts.')
  const { messaging, messagingModule } = await getFirebaseMessaging()

  const workerConfig = encodeURIComponent(JSON.stringify(firebaseConfig))
  const registration = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?config=${workerConfig}`, { scope: '/' })
  await navigator.serviceWorker.ready
  debugPush('service worker ready', {
    scope: registration.scope,
    active: Boolean(registration.active),
    scriptPath: registration.active ? new URL(registration.active.scriptURL).pathname : null,
  })
  const token = await messagingModule.getToken(messaging, {
    vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: registration,
  })
  if (!token) throw new Error('Could not register this device for push notifications.')
  debugPush('FCM registration token obtained', { tokenLength: token.length })
  const response = await registerPushToken(token)
  debugPush('backend accepted device registration', { httpStatus: response.status })
  return token
}

export const subscribeToForegroundPush = async (onNotification) => {
  const { messaging, messagingModule } = await getFirebaseMessaging()
  debugPush('foreground push listener attached')
  return messagingModule.onMessage(messaging, (payload) => {
    debugPush('foreground push received', { type: payload.data?.type || 'notification', hasNotification: Boolean(payload.notification) })
    onNotification(payload)
  })
}

export const getPushDiagnostics = async () => {
  const response = await fetchPushStatus()
  const serverStatus = response.data.data.push
  const diagnostics = {
    browserPermission: 'Notification' in window ? Notification.permission : 'unsupported',
    secureContext: window.isSecureContext,
    clientConfigured: hasFirebaseConfig,
    missingClientVariables: missingFirebaseVariables,
    clientProjectId: firebaseConfig.projectId || null,
    ...serverStatus,
    projectMatches: Boolean(firebaseConfig.projectId && serverStatus.projectId && firebaseConfig.projectId === serverStatus.projectId),
  }
  debugPush('push diagnostics fetched', diagnostics)
  return diagnostics
}
