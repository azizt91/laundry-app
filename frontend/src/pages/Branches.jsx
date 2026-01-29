import { useEffect, useRef, useState } from 'react'
import { apiFetch } from '../lib/api'
import { getCache, setCache } from '../lib/cache'
import SkeletonTable from '../components/SkeletonTable'
import EmptyState from '../components/EmptyState'

export default function Branches() {
  const [branches, setBranches] = useState([])
  const [form, setForm] = useState({ name: '', address: '', phone: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const firstInputRef = useRef(null)

  const load = async () => {
    setLoading(true)
    try {
      const cached = getCache('branches')
      if (cached) setBranches(cached)
      const data = await apiFetch(`/branches?_t=${Date.now()}`)
      setBranches(data || [])
      if (data) setCache('branches', data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])
  useEffect(() => {
    firstInputRef.current?.focus()
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) {
      setError('Nama cabang wajib diisi')
      firstInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      firstInputRef.current?.focus()
      return
    }

    try {
      const url = form.id ? `/branches/${form.id}` : '/branches'
      const method = form.id ? 'PUT' : 'POST'
      await apiFetch(url, { method, body: JSON.stringify(form) })

      window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'success', message: form.id ? 'Cabang diperbarui' : 'Cabang ditambahkan' } }))
      setForm({ name: '', address: '', phone: '' })
      load()
    } catch (e) {
      setError('Gagal menyimpan cabang')
    }
  }

  return (
    <div className="grid md:grid-cols-3 gap-6">
      <div className="md:col-span-2">
        {loading ? (
          <SkeletonTable rows={6} />
        ) : branches.length === 0 ? (
          <EmptyState
            icon="🏬"
            title="Belum ada cabang"
            description="Tambahkan cabang untuk mulai beroperasi."
            actionLabel="Tambah Cabang"
            onAction={() => firstInputRef.current?.focus()}
          />
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
              <h2 className="font-semibold">Cabang</h2>
            </div>
            <ul>
              {branches.map((b) => (
                <li key={b.id} className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-between items-start">
                  <div>
                    <div className="font-medium">{b.name}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-300">{b.address}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-300">{b.phone}</div>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => {
                        setForm({ id: b.id, name: b.name, address: b.address || '', phone: b.phone || '' })
                        firstInputRef.current?.focus()
                      }}
                      className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded"
                      title="Edit"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                    </button>
                    <button
                      onClick={async () => {
                        if (!confirm('Hapus cabang ini?')) return
                        try {
                          await apiFetch(`/branches/${b.id}`, { method: 'DELETE' })
                          window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'success', message: 'Cabang dihapus' } }))
                          load()
                        } catch (e) {
                          alert('Gagal menghapus cabang')
                        }
                      }}
                      className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded"
                      title="Hapus"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="font-semibold">{form.id ? 'Edit Cabang' : 'Tambah Cabang'}</h2>
        </div>
        <form className="p-4 space-y-3" onSubmit={submit}>
          <input
            ref={firstInputRef}
            className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
            placeholder="Nama"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          {error && <div className="text-red-600 text-sm">{error}</div>}
          <input
            className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
            placeholder="Alamat"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
          <input
            className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
            placeholder="Telepon"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          <div className="flex space-x-2">
            <button
              className="flex-1 px-4 py-2 rounded bg-blue-600 text-white"
              type="submit"
            >
              {form.id ? 'Simpan Perubahan' : 'Simpan'}
            </button>
            {form.id && (
              <button
                type="button"
                onClick={() => {
                  setForm({ name: '', address: '', phone: '' })
                  setError('')
                }}
                className="px-4 py-2 rounded bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
              >
                Batal
              </button>
            )}
          </div>

          <div className="fixed inset-x-0 bottom-0 md:hidden p-3">
            {/* Mobile sticky button removed for simplicity or update similarly if needed */}
          </div>
        </form>
      </div>
    </div>
  )
}
