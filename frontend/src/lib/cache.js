export function getCache(key, ttlMs = 5 * 60 * 1000) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const obj = JSON.parse(raw)
    if (!obj || !obj.t || !obj.v) return null
    if (Date.now() - obj.t > ttlMs) return null
    return obj.v
  } catch { return null }
}

export function setCache(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify({ t: Date.now(), v: value }))
  } catch { void 0 }
}
