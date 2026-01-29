import { useEffect, useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { apiFetch } from '../lib/api'

export default function Harga() {
  const [branches, setBranches] = useState([])
  const [services, setServices] = useState([])
  const [items, setItems] = useState([])
  const [userBranchId, setUserBranchId] = useState(null)
  const [role, setRole] = useState('')
  const [branchFilter, setBranchFilter] = useState('')
  const [form, setForm] = useState({ id: null, branch_id: '', service_type_id: '', price_per_unit: '' })

  const checkUserScope = async () => {
    try {
      const me = await apiFetch('/me')
      const bId = me?.branch_id || me?.user?.branch_id
      const r = me?.roles?.[0] || me?.user?.roles?.[0] || me?.role || ''
      setRole(r)
      if (bId) {
        setUserBranchId(bId)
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
  const loadServices = async () => {
    const res = await apiFetch('/service-types')
    if (res) setServices(res)
  }
  const load = async () => {
    const res = await apiFetch(`/service-prices?_t=${Date.now()}`)
    if (res) setItems(res)
  }

  useEffect(() => {
    checkUserScope()
    loadBranches()
    loadServices()
    load()
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    const url = form.id ? `/service-prices/${form.id}` : `/service-prices`
    const method = form.id ? 'PUT' : 'POST'

    const res = await apiFetch(url, {
      method,
      body: JSON.stringify({ ...form, price_per_unit: Number(form.price_per_unit || 0) }),
    })
    if (res) {
      setForm({ id: null, branch_id: userBranchId || '', service_type_id: '', price_per_unit: '' })
      window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'success', message: form.id ? 'Harga diperbarui' : 'Harga ditambahkan' } }))
      load()
    }
  }

  const edit = (item) => {
    setForm({
      id: item.id,
      branch_id: item.branch_id,
      service_type_id: item.service_type_id,
      price_per_unit: item.price_per_unit
    })
  }

  const hapus = async (id) => {
    if (!confirm('Hapus harga layanan ini?')) return
    const res = await apiFetch(`/service-prices/${id}`, { method: 'DELETE' })
    if (res !== null) {
      window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'success', message: 'Harga dihapus' } }))
      load()
    }
  }

  const filteredItems = items.filter(p => {
    if (branchFilter && String(p.branch_id) !== String(branchFilter)) return false
    return true
  })

  return (
    <div className="grid md:grid-cols-3 gap-6 max-w-full">
      <div className="md:col-span-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 overflow-hidden w-full min-w-0">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center flex-wrap gap-2">
          <h2 className="font-semibold">Harga Layanan per Cabang</h2>
          {role === 'owner' && (
            <select
              className="border rounded-lg px-3 py-1 text-sm dark:bg-gray-900 dark:border-gray-600"
              value={branchFilter}
              onChange={e => setBranchFilter(e.target.value)}
            >
              <option value="">Semua Cabang</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          )}
        </div>
        <div className="overflow-x-auto w-full">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="text-left p-3">Cabang</th>
                <th className="text-left p-3">Layanan</th>
                <th className="text-left p-3">Satuan</th>
                <th className="text-left p-3">Harga / Satuan</th>
                <th className="text-center p-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map(p => (
                <tr key={p.id} className="border-t border-gray-200 dark:border-gray-700 whitespace-nowrap">
                  <td className="p-3">{p.branch?.name}</td>
                  <td className="p-3">{p.service_type?.name}</td>
                  <td className="p-3">{p.service_type?.pricing_unit === 'kg' ? 'Kilogram' : 'Item'}</td>
                  <td className="p-3">Rp {Number(p.price_per_unit).toLocaleString('id-ID')}</td>
                  <td className="p-3 text-center space-x-2">
                    <button
                      onClick={() => edit(p)}
                      className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded"
                      title="Edit"
                    >
                      <Pencil size={18} />
                    </button>
                    <button
                      onClick={() => hapus(p.id)}
                      className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded"
                      title="Hapus"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr><td className="p-4 text-gray-500 dark:text-gray-400" colSpan="5">Belum ada harga layanan.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 w-full overflow-hidden min-w-0">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="font-semibold">{form.id ? 'Edit Harga' : 'Atur Harga'}</h2>
        </div>
        <form className="p-4 space-y-3" onSubmit={submit}>
          {(role === 'owner' || !userBranchId) && (
            <select
              className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
              value={form.branch_id}
              onChange={(e) => setForm({ ...form, branch_id: e.target.value })}
              required
            >
              <option value="">Pilih Cabang</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          )}
          <select
            className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
            value={form.service_type_id}
            onChange={(e) => setForm({ ...form, service_type_id: e.target.value })}
            required
          >
            <option value="">Pilih Layanan</option>
            {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <input
            className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
            placeholder="Harga per Satuan (Rp)"
            value={form.price_per_unit}
            onChange={(e) => setForm({ ...form, price_per_unit: e.target.value })}
            required
          />
          <div className="flex space-x-2">
            <button className="flex-1 px-4 py-2 rounded bg-blue-600 text-white" type="submit">
              {form.id ? 'Simpan' : 'Tambah'}
            </button>
            {form.id && (
              <button
                type="button"
                onClick={() => setForm({ id: null, branch_id: userBranchId || '', service_type_id: '', price_per_unit: '' })}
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
