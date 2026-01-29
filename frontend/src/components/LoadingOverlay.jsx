import { useEffect, useState } from 'react'

export default function LoadingOverlay() {
  const [count, setCount] = useState(0)

  useEffect(() => {
    const onLoading = (e) => setCount(e.detail?.loadingCount ?? 0)
    window.addEventListener('app:loading', onLoading)
    return () => window.removeEventListener('app:loading', onLoading)
  }, [])

  if (count <= 0) return null
  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center">
      <div className="px-4 py-3 rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center gap-3">
        <span className="animate-spin inline-block w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full"></span>
        <span className="text-sm">Memuat data...</span>
      </div>
    </div>
  )
}
