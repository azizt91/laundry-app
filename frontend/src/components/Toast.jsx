import { useEffect, useState } from 'react'

export default function Toast() {
  const [items, setItems] = useState([])

  useEffect(() => {
    const onToast = (e) => {
      const { type = 'info', message = '' } = e.detail || {}
      const id = crypto.randomUUID()
      setItems((prev) => [...prev, { id, type, message }])
      setTimeout(() => {
        setItems((prev) => prev.filter((t) => t.id !== id))
      }, 4000)
    }
    window.addEventListener('app:toast', onToast)
    return () => window.removeEventListener('app:toast', onToast)
  }, [])

  const bg = (type) =>
    type === 'success'
      ? 'bg-green-600'
      : type === 'error'
      ? 'bg-red-600'
      : type === 'warning'
      ? 'bg-yellow-600'
      : 'bg-gray-800'

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2">
      {items.map((t) => (
        <div key={t.id} className={`text-white px-4 py-2 rounded shadow ${bg(t.type)}`}>
          {t.message}
        </div>
      ))}
    </div>
  )
}
