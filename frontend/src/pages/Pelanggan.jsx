import { useEffect, useState } from 'react'
import { apiFetch } from '../lib/api'

export default function Pelanggan() {
  const [branches, setBranches] = useState([])
  const [items, setItems] = useState([])
  const [branchId, setBranchId] = useState('')
  const [userBranchId, setUserBranchId] = useState(null)
  const [q, setQ] = useState('')
  const [form, setForm] = useState({ name: '', phone: '', address: '', branch_id: '' })

  const checkUserScope = async () => {
    try {
      const me = await apiFetch('/me')
      const bId = me?.branch_id || me?.user?.branch_id
      if (bId) {
        setUserBranchId(bId)
        setBranchId(bId)
        setForm(f => ({ ...f, branch_id: bId }))
      }
    } catch (e) {
      console.error(e)
    }
  }

  const loadBranches = async () => {
    const res = await apiFetch('/branches')
    if (res) setBranches(res)
  }

  const load = async () => {
    const params = new URLSearchParams()
    if (branchId) params.set('branch_id', branchId)
    else if (userBranchId) params.set('branch_id', userBranchId)
    
    if (q) params.set('q', q)
    params.set('_t', Date.now())
    const res = await apiFetch(`/customers?` + params.toString())
    if (res?.data) {
      setItems(res.data || [])
    }
  }

  useEffect(() => {
    checkUserScope()
    loadBranches()
  }, [])

  useEffect(() => {
    load()
  }, [branchId, userBranchId])

  const submit = async (e) => {
    e.preventDefault()
    const url = form.id ? `/customers/${form.id}` : `/customers`
    const method = form.id ? 'PUT' : 'POST'

    const res = await apiFetch(url, {
      method,
      body: JSON.stringify(form),
    })

    if (res) {
      setForm({ name: '', phone: '', address: '', branch_id: userBranchId || '' })
      window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'success', message: form.id ? 'Pelanggan diperbarui' : 'Pelanggan ditambahkan' } }))
      load()
    }
  }

  return (
    <div className="grid md:grid-cols-3 gap-6 max-w-full">
      <div className="md:col-span-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 overflow-hidden w-full min-w-0">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex flex-col md:flex-row md:items-center gap-4">
          <h2 className="font-semibold text-lg">Pelanggan</h2>
          <div className="flex flex-col md:flex-row gap-2 flex-1 w-full min-w-0">
            {!userBranchId && (
              <select
                className="border rounded-lg px-3 py-2 dark:bg-gray-900 dark:border-gray-700 w-full md:w-auto"
                value={branchId}
                onChange={(e) => { setBranchId(e.target.value); setTimeout(load, 0) }}
              >
                <option value="">Semua Cabang</option>
                {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            )}
            <div className="flex gap-2 flex-1 w-full min-w-0">
              <input
                className="border rounded-lg px-3 py-2 flex-1 dark:bg-gray-900 dark:border-gray-700 w-full min-w-0"
                placeholder="Cari nama/telepon..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && load()}
              />
              <button className="px-4 py-2 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors shrink-0" onClick={load}>Cari</button>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto max-w-full">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="text-left p-3">Nama</th>
                <th className="text-left p-3">Telepon</th>
                <th className="text-left p-3">Alamat</th>
                <th className="text-left p-3">Cabang</th>
                <th className="text-left p-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.map(c => (
                <tr key={c.id} className="border-t border-gray-200 dark:border-gray-700">
                  <td className="p-3">{c.name}</td>
                  <td className="p-3">{c.phone}</td>
                  <td className="p-3">{c.address}</td>
                  <td className="p-3">{c.branch?.name}</td>
                  <td className="p-3 text-center space-x-2">
                    <button
                      onClick={() => {
                        setForm({ id: c.id, name: c.name, phone: c.phone || '', address: c.address || '', branch_id: c.branch_id })
                      }}
                      className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded"
                      title="Edit"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                    </button>
                    <button
                      onClick={async () => {
                        if (!confirm('Hapus pelanggan ini?')) return
                        const res = await apiFetch(`/customers/${c.id}`, { method: 'DELETE' })
                        if (res !== null) { // apiFetch resolves valid even if no content
                          window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'success', message: 'Pelanggan dihapus' } }))
                          load()
                        }
                      }}
                      className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded"
                      title="Hapus"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr><td className="p-4 text-gray-500 dark:text-gray-400" colSpan="5">Belum ada pelanggan.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 w-full overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="font-semibold">{form.id ? 'Edit Pelanggan' : 'Tambah Pelanggan'}</h2>
        </div>
        <form className="p-4 space-y-3" onSubmit={submit}>
          {!userBranchId && (
            <select
              className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
              value={form.branch_id}
              onChange={(e) => setForm({ ...form, branch_id: e.target.value })}
            >
              <option value="">Pilih Cabang</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          )}
          <input
            className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
            placeholder="Nama"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <input
            className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
            placeholder="Telepon"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          <input
            className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
            placeholder="Alamat"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
          <div className="flex space-x-2">
            <button className="flex-1 px-4 py-2 rounded bg-blue-600 text-white" type="submit">
              {form.id ? 'Simpan' : 'Tambah'}
            </button>
            {form.id && (
              <button
                type="button"
                onClick={() => setForm({ name: '', phone: '', address: '', branch_id: userBranchId || '' })}
                className="px-4 py-2 rounded bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
              >
                Batal
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
