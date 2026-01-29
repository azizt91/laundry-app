import { useEffect, useState } from 'react'
import { clearOffline } from '../lib/api'

export default function OfflineBanner() {
  const [offline, setOffline] = useState(false)

  useEffect(() => {
    const onOffline = (e) => setOffline(Boolean(e.detail?.offline))
    window.addEventListener('app:offline', onOffline)
    return () => window.removeEventListener('app:offline', onOffline)
  }, [])

  if (!offline) return null
  return (
    <div className="fixed top-0 inset-x-0 z-40">
      <div className="mx-auto max-w-6xl">
        <div className="m-2 px-4 py-2 rounded bg-yellow-100 dark:bg-yellow-900/40 border border-yellow-300 dark:border-yellow-700 flex items-center justify-between text-sm">
          <span>Tidak dapat terhubung ke server. Periksa koneksi Anda.</span>
          <button
            className="px-3 py-1 rounded bg-yellow-600 text-white"
            onClick={() => clearOffline()}
          >
            Coba lagi
          </button>
        </div>
      </div>
    </div>
  )
}
