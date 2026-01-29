let loadingCount = 0

export const API_URL = import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' ? 'http://127.0.0.1:8000/api' : 'https://laundry.apikcorporation.my.id/api')
export const BASE_URL = API_URL.replace(/\/api\/?$/, '')

export function getImageUrl(path) {
  if (!path) return null
  
  // Clean path from accidentally saved localhost URLs or direct http usage
  let cleanPath = path
  if (typeof path === 'string') {
     cleanPath = path.replace(/^http:\/\/127\.0\.0\.1:8000\//, '')
                     .replace(/^http:\/\/localhost:8000\//, '')
                     .replace(/^http:\/\/127\.0\.0\.1\//, '')
                     .replace(/^http:\/\/localhost\//, '')
  }

  if (cleanPath.startsWith('http')) return cleanPath

  // Ensure no double slash and handle clean concatenation
  const baseUrl = BASE_URL.endsWith('/') ? BASE_URL : `${BASE_URL}/`
  const relativePath = cleanPath.startsWith('/') ? cleanPath.slice(1) : cleanPath
  
  return `${baseUrl}${relativePath}`
}

export function apiFetch(path, options = {}) {
  const API = API_URL
  const token = localStorage.getItem('token') || ''
  const headers = {
    ...(options.headers || {}),
    'Accept': 'application/json',
    ...(options.body && !('Content-Type' in (options.headers || {})) ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
  const url = path.startsWith('http') ? path : API + path

  if (!options.skipLoading) {
    loadingCount++
    window.dispatchEvent(new CustomEvent('app:loading', { detail: { loadingCount } }))
  }

  return fetch(url, { ...options, headers })
    .then(async (res) => {
      if (!options.skipLoading) {
        loadingCount = Math.max(loadingCount - 1, 0)
        window.dispatchEvent(new CustomEvent('app:loading', { detail: { loadingCount } }))
      }
      if (res.status === 401) {
        window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'error', message: 'Sesi berakhir. Harap masuk kembali.' } }))
        localStorage.removeItem('token')
        window.location.href = '/login'
        return Promise.reject(new Error('Unauthorized'))
      }
      if (res.status === 403) {
        window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'error', message: 'Akses ditolak.' } }))
        return Promise.reject(new Error('Forbidden'))
      }
      if (!res.ok) {
        const text = await res.text().catch(() => '')
        window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'error', message: 'Terjadi kesalahan pada server.' } }))
        return Promise.reject(new Error(text || 'Server error'))
      }
      const ct = res.headers.get('Content-Type') || ''
      if (ct.includes('application/json')) return res.json()
      return res
    })
    .catch((err) => {
      if (!options.skipLoading) {
        loadingCount = Math.max(loadingCount - 1, 0)
        window.dispatchEvent(new CustomEvent('app:loading', { detail: { loadingCount } }))
      }
      window.dispatchEvent(new CustomEvent('app:offline', { detail: { offline: true } }))
      return Promise.reject(err)
    })
}

export function clearOffline() {
  window.dispatchEvent(new CustomEvent('app:offline', { detail: { offline: false } }))
}
