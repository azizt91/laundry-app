import { useEffect, useState } from 'react'
import { useEventListener } from '../lib/hooks.js'

export default function LoadingOverlay() {
  const [count, setCount] = useState(0)
  const [offline, setOffline] = useState(false)
  useEventListener('app:loading', (e) => setCount(e.detail?.loadingCount || 0))
  useEventListener('app:offline', (e) => setOffline(!!e.detail?.offline))
  useEffect(() => {
    const fn = () => setOffline(false)
    window.addEventListener('focus', fn)
    return () => window.removeEventListener('focus', fn)
  }, [])
  return (
    <>
      {offline && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded bg-red-600 text-white text-sm">
          Tidak dapat terhubung ke server. Periksa koneksi Anda.
        </div>
      )}
      {count > 0 && (
        <div className="fixed inset-0 z-40 bg-black/20 flex items-center justify-center">
          <div className="px-4 py-3 rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
            <div className="animate-spin h-5 w-5 border-2 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
            <div className="mt-2 text-sm text-gray-700 dark:text-gray-300">Memuat...</div>
          </div>
        </div>
      )}
    </>
  )
}
