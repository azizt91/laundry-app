import { useEffect, useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { apiFetch } from '../lib/api'

export default function Layanan() {
  const [items, setItems] = useState([])
  const [form, setForm] = useState({ id: null, name: '', pricing_unit: 'kg' })

  const load = async () => {
    const res = await apiFetch(`/service-types?_t=${Date.now()}`)
    if (res) setItems(res)
  }

  useEffect(() => { load() }, [])

  const submit = async (e) => {
    e.preventDefault()
    const url = form.id ? `/service-types/${form.id}` : `/service-types`
    const method = form.id ? 'PUT' : 'POST'

    const res = await apiFetch(url, {
      method,
      body: JSON.stringify(form),
    })
    if (res) {
      setForm({ id: null, name: '', pricing_unit: 'kg' })
      window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'success', message: form.id ? 'Layanan diperbarui' : 'Layanan ditambahkan' } }))
      load()
    }
  }

  const edit = (item) => {
    setForm({ id: item.id, name: item.name, pricing_unit: item.pricing_unit })
  }

  const hapus = async (id) => {
    if (!confirm('Hapus layanan ini?')) return
    const res = await apiFetch(`/service-types/${id}`, { method: 'DELETE' })
    if (res !== null) {
      window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'success', message: 'Layanan dihapus' } }))
      load()
    }
  }

  return (
    <div className="grid md:grid-cols-3 gap-6">
      <div className="md:col-span-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="font-semibold">Layanan</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="text-left p-3">Nama Layanan</th>
                <th className="text-left p-3">Satuan</th>
                <th className="text-center p-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.map(s => (
                <tr key={s.id} className="border-t border-gray-200 dark:border-gray-700 whitespace-nowrap">
                  <td className="p-3">{s.name}</td>
                  <td className="p-3">{s.pricing_unit === 'kg' ? 'Kilogram' : 'Item'}</td>
                  <td className="p-3 text-center space-x-2">
                    <button
                      onClick={() => edit(s)}
                      className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded"
                      title="Edit"
                    >
                      <Pencil size={18} />
                    </button>
                    <button
                      onClick={() => hapus(s.id)}
                      className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded"
                      title="Hapus"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr><td className="p-4 text-gray-500 dark:text-gray-400" colSpan="3">Belum ada layanan.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="font-semibold">{form.id ? 'Edit Layanan' : 'Tambah Layanan'}</h2>
        </div>
        <form className="p-4 space-y-3" onSubmit={submit}>
          <input
            className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
            placeholder="Nama Layanan"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <select
            className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
            value={form.pricing_unit}
            onChange={(e) => setForm({ ...form, pricing_unit: e.target.value })}
          >
            <option value="kg">Kilogram</option>
            <option value="item">Item</option>
          </select>
          <div className="flex space-x-2">
            <button className="flex-1 px-4 py-2 rounded bg-blue-600 text-white" type="submit">
              {form.id ? 'Simpan' : 'Tambah'}
            </button>
            {form.id && (
              <button
                type="button"
                onClick={() => setForm({ id: null, name: '', pricing_unit: 'kg' })}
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
