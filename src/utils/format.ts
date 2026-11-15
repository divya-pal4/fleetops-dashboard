export function formatRelative(iso: string | null, now = Date.now()): string {
  if (!iso) return 'Never'
  const sec = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000))
  if (sec < 60) return 'Just now'
  const min = Math.round(sec / 60)
  if (min < 60) return `${min} min ago`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr} h ${min % 60 ? `${min % 60} min ` : ''}ago`
  const day = Math.floor(hr / 24)
  return `${day} d ago`
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m ? `${h} h ${m} min` : `${h} h`
}

export const formatKm = (km: number) => `${km.toFixed(1)} km`
export const formatSpeed = (kmph: number) => `${Math.round(kmph)} km/h`

export function formatCoords(lat: number | null, lng: number | null): string {
  return lat === null || lng === null ? '—' : `${lat.toFixed(4)}, ${lng.toFixed(4)}`
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
