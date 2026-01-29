import { useEffect, useState } from 'react'
import { Pencil, Trash2, Calendar, FileText, DollarSign, Building2 } from 'lucide-react'
import { apiFetch } from '../lib/api'

export default function Expenses() {
  const [items, setItems] = useState([])
  const [branches, setBranches] = useState([])
  const [userBranchId, setUserBranchId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 })
  
  const today = new Date().toISOString().split('T')[0]
  
  const [form, setForm] = useState({
    id: null,
    branch_id: '',
    category: '',
    description: '',
    amount: '',
    expense_date: today
  })

  // Filter state
  const [filters, setFilters] = useState({
    branch_id: '',
    start_date: '',
    end_date: ''
  })

  const loadBranches = async () => {
    try {
      const res = await apiFetch('/branches')
      if (res) {
        setBranches(res)
        // Check if user is restricted to one branch (Branch Admin)
        // If the API returns only 1 branch, it might be the only one they can see
        if (res.length === 1) {
            setUserBranchId(res[0].id)
            setForm(f => ({ ...f, branch_id: res[0].id }))
        }
      }
    } catch (e) {
      // ignore
    }
  }

  const load = async (page = 1) => {
    setLoading(true)
    const params = new URLSearchParams({ page })
    if (filters.branch_id) params.append('branch_id', filters.branch_id)
    if (filters.start_date) params.append('start_date', filters.start_date)
    if (filters.end_date) params.append('end_date', filters.end_date)

    const res = await apiFetch(`/expenses?${params.toString()}`)
    if (res && res.data) {
      setItems(res.data)
      setPagination({
        current_page: res.current_page,
        last_page: res.last_page,
        total: res.total
      })
    }
    setLoading(false)
  }

  useEffect(() => {
    loadBranches()
    load()
  }, [])

  useEffect(() => {
    load()
  }, [filters])

  const submit = async (e) => {
    e.preventDefault()
    const url = form.id ? `/expenses/${form.id}` : `/expenses`
    const method = form.id ? 'PUT' : 'POST'

    const payload = { ...form }
    // If user has a locked branch, ensure it's set
    if (userBranchId) payload.branch_id = userBranchId

    try {
        const res = await apiFetch(url, {
            method,
            body: JSON.stringify(payload),
        })
        if (res) {
            setForm({
                id: null,
                branch_id: userBranchId || '',
                category: '',
                description: '',
                amount: '',
                expense_date: today
            })
            window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'success', message: form.id ? 'Pengeluaran diperbarui' : 'Pengeluaran ditambahkan' } }))
            load(pagination.current_page)
        }
    } catch (err) {
        window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'error', message: err.message || 'Gagal menyimpan data' } }))
    }
  }

  const edit = (item) => {
    setForm({
      id: item.id,
      branch_id: item.branch_id,
      category: item.category,
      description: item.description || '',
      amount: item.amount,
      expense_date: item.expense_date ? item.expense_date.split('T')[0] : today
    })
  }

  const hapus = async (id) => {
    if (!confirm('Hapus data pengeluaran ini?')) return
    try {
        const res = await apiFetch(`/expenses/${id}`, { method: 'DELETE' })
        if (res !== null) {
            window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'success', message: 'Data dihapus' } }))
            load(pagination.current_page)
        }
    } catch (err) {
        window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'error', message: err.message || 'Gagal menghapus data' } }))
    }
  }

  const formatRupiah = (val) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(val)
  }

  const formatDate = (dateString) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
  }

  return (
    <div className="grid md:grid-cols-3 gap-6 max-w-full">
      <div className="md:col-span-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 w-full min-w-0 flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center flex-wrap gap-2">
          <h2 className="font-semibold">Daftar Pengeluaran</h2>
          
          <div className="flex gap-2 text-sm flex-wrap">
            {branches.length > 1 && (
                <select 
                    className="border rounded px-2 py-1 dark:bg-gray-900 dark:border-gray-700"
                    value={filters.branch_id}
                    onChange={e => setFilters({...filters, branch_id: e.target.value})}
                >
                    <option value="">Semua Cabang</option>
                    {branches.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                </select>
            )}
            <input 
                type="date" 
                className="border rounded px-2 py-1 dark:bg-gray-900 dark:border-gray-700"
                value={filters.start_date}
                onChange={e => setFilters({...filters, start_date: e.target.value})}
            />
            <span className="self-center">-</span>
             <input 
                type="date" 
                className="border rounded px-2 py-1 dark:bg-gray-900 dark:border-gray-700"
                value={filters.end_date}
                onChange={e => setFilters({...filters, end_date: e.target.value})}
            />
          </div>
        </div>
        
        <div className="overflow-x-auto flex-1">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="text-left p-3">Tanggal</th>
                <th className="text-left p-3">Kategori</th>
                <th className="text-left p-3">Deskripsi</th>
                <th className="text-right p-3">Jumlah</th>
                {branches.length > 1 && <th className="text-left p-3">Cabang</th>}
                <th className="text-center p-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" className="p-4 text-center">Memuat data...</td></tr>
              ) : items.length > 0 ? (
                items.map(item => (
                    <tr key={item.id} className="border-t border-gray-200 dark:border-gray-700">
                      <td className="p-3 whitespace-nowrap">{formatDate(item.expense_date)}</td>
                      <td className="p-3 font-medium">{item.category}</td>
                      <td className="p-3 text-gray-500 max-w-xs truncate">{item.description || '-'}</td>
                      <td className="p-3 text-right font-medium">{formatRupiah(item.amount)}</td>
                      {branches.length > 1 && (
                        <td className="p-3 text-gray-500">{item.branch?.name || '-'}</td>
                      )}
                      <td className="p-3 text-center space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => edit(item)}
                          className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded"
                          title="Edit"
                        >
                          <Pencil size={18} />
                        </button>
                        <button
                          onClick={() => hapus(item.id)}
                          className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded"
                          title="Hapus"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                ))
              ) : (
                <tr><td className="p-4 text-gray-500 dark:text-gray-400 text-center" colSpan="6">Belum ada data pengeluaran.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.last_page > 1 && (
            <div className="p-3 border-t border-gray-200 dark:border-gray-700 flex justify-center gap-2">
                <button 
                    disabled={pagination.current_page === 1}
                    onClick={() => load(pagination.current_page - 1)}
                    className="px-3 py-1 rounded border disabled:opacity-50 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                    Prev
                </button>
                <span className="self-center text-sm text-gray-500">
                    Hal {pagination.current_page} dari {pagination.last_page}
                </span>
                <button 
                    disabled={pagination.current_page === pagination.last_page}
                    onClick={() => load(pagination.current_page + 1)}
                    className="px-3 py-1 rounded border disabled:opacity-50 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                    Next
                </button>
            </div>
        )}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 h-fit sticky top-20 w-full min-w-0">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="font-semibold">{form.id ? 'Edit Pengeluaran' : 'Catat Pengeluaran'}</h2>
        </div>
        <form className="p-4 space-y-4" onSubmit={submit}>
          
          {/* Branch Selection for Owner */}
          {branches.length > 1 && (
             <div>
                <label className="block text-sm font-medium mb-1">Cabang</label>
                <select
                    className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                    value={form.branch_id}
                    onChange={(e) => setForm({ ...form, branch_id: e.target.value })}
                    required
                >
                    <option value="">Pilih Cabang</option>
                    {branches.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                </select>
             </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">Tanggal</label>
            <div className="relative">
                <Calendar className="absolute left-3 top-2.5 text-gray-400" size={18} />
                <input
                    type="date"
                    className="w-full border rounded pl-10 pr-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                    value={form.expense_date}
                    onChange={(e) => setForm({ ...form, expense_date: e.target.value })}
                    required
                />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Kategori</label>
            <div className="relative">
                <FileText className="absolute left-3 top-2.5 text-gray-400" size={18} />
                <input
                    list="categories"
                    className="w-full border rounded pl-10 pr-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                    placeholder="Contoh: Listrik, Gaji, Sewa"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    required
                />
                <datalist id="categories">
                    <option value="Listrik" />
                    <option value="Air" />
                    <option value="Gaji Karyawan" />
                    <option value="Sewa Tempat" />
                    <option value="Perlengkapan" />
                    <option value="Maintenance" />
                    <option value="Lainnya" />
                </datalist>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Nominal (Rp)</label>
            <div className="relative">
                <DollarSign className="absolute left-3 top-2.5 text-gray-400" size={18} />
                <input
                    type="number"
                    className="w-full border rounded pl-10 pr-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                    placeholder="0"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    required
                    min="0"
                />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Deskripsi (Opsional)</label>
            <textarea
                className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                rows="3"
                placeholder="Keterangan tambahan..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
            ></textarea>
          </div>

          <div className="flex space-x-2 pt-2">
            <button className="flex-1 px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700 transition-colors" type="submit">
              {form.id ? 'Simpan Perubahan' : 'Simpan'}
            </button>
            {form.id && (
              <button
                type="button"
                onClick={() => setForm({ 
                    id: null, 
                    branch_id: userBranchId || '', 
                    category: '', 
                    description: '', 
                    amount: '', 
                    expense_date: today 
                })}
                className="px-4 py-2 rounded bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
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
