const STORAGE_KEY = 'restaurant-guest-session'

export default function getGuestSessionId() {
  const existing = localStorage.getItem(STORAGE_KEY)
  if (existing) return existing

  const randomUUID = typeof crypto !== 'undefined' && crypto.randomUUID
  const sessionId = randomUUID
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, character => {
      const random = Math.floor(Math.random() * 16)
      return (character === 'x' ? random : (random & 0x3) | 0x8).toString(16)
    })
  localStorage.setItem(STORAGE_KEY, sessionId)
  return sessionId
}
