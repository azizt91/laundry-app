import { useRef, useState, useEffect } from 'react'
import { apiFetch } from '../lib/api'

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', branch_id: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const firstInputRef = useRef(null)

  useEffect(() => {
    const theme = localStorage.getItem('theme') || 'light'
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    const payload = { ...form, branch_id: form.branch_id ? Number(form.branch_id) : null }
    try {
      const data = await apiFetch('/register', { method: 'POST', body: JSON.stringify(payload) })
      localStorage.setItem('token', data.token)
    } catch {
      setError('Register gagal')
      firstInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      firstInputRef.current?.focus()
      setSubmitting(false)
      return
    }
    window.location.href = '/'
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-xl font-semibold mb-4">Daftar</h2>
        {error && <div className="text-red-600 mb-2">{error}</div>}
        <form className="space-y-3" onSubmit={submit}>
          <input
            ref={firstInputRef}
            className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
            placeholder="Nama Lengkap"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            autoFocus
          />
          <input
            className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
            placeholder="Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <input
            className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
            placeholder="Kata Sandi"
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <input
            className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
            placeholder="ID Cabang (opsional)"
            value={form.branch_id}
            onChange={(e) => setForm({ ...form, branch_id: e.target.value })}
          />
          <button className="hidden md:inline-flex px-4 py-2 rounded bg-blue-600 text-white" type="submit" disabled={submitting}>
            {submitting ? 'Memproses...' : 'Buat Akun'}
          </button>
          <div className="fixed inset-x-0 bottom-0 md:hidden p-3">
            <div className="mx-auto max-w-6xl">
              <div className="rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-3 flex justify-end">
                <button className="w-full px-4 py-2 rounded bg-blue-600 text-white" type="submit" disabled={submitting}>
                  {submitting ? 'Memproses...' : 'Buat Akun'}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
