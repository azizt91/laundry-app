import { useEffect, useMemo, useState } from 'react'
import { apiFetch } from '../lib/api'

export default function Laporan() {
  const [activeTab, setActiveTab] = useState('transactions') // transactions | expenses
  const [branches, setBranches] = useState([])
  const [filters, setFilters] = useState({ start: '', end: '', branch_id: '', status: '', q: '', sort: 'created_at', dir: 'desc', page: 1 })
  const [data, setData] = useState({ data: [], total: 0, current_page: 1, last_page: 1 })
  const [userBranchId, setUserBranchId] = useState(null)

  const statusOptions = [
    { value: '', label: 'Semua Status' },
    { value: 'received', label: 'Diterima' },
    { value: 'washing', label: 'Cuci' },
    { value: 'drying', label: 'Pengeringan' },
    { value: 'ironing', label: 'Setrika' },
    { value: 'ready', label: 'Siap' },
    { value: 'picked_up', label: 'Diambil' },
  ]

  const loadBranches = async () => {
    const res = await apiFetch('/branches')
    if (res) setBranches(res)
  }

  const checkUserScope = async () => {
    try {
      const me = await apiFetch('/me')
      const bId = me?.branch_id || me?.user?.branch_id
      if (bId) {
        setUserBranchId(bId)
        setFilters(f => ({ ...f, branch_id: bId }))
      }
    } catch (e) {
      console.error(e)
    }
  }

  const load = async () => {
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([k, v]) => {
      if (k === 'status' && activeTab === 'expenses') return // skip status for expenses
      if (v !== '' && v !== null && v !== undefined) params.set(k, v)
    })
    
    const endpoint = activeTab === 'transactions' ? '/reports/transactions' : '/reports/expenses'
    const res = await apiFetch(`${endpoint}?` + params.toString())
    if (res) setData(res)
  }

  useEffect(() => { 
    loadBranches()
    checkUserScope()
  }, [])
  useEffect(() => { 
    setFilters(f => ({ ...f, page: 1, sort: activeTab === 'transactions' ? 'created_at' : 'expense_date' })) 
  }, [activeTab])
  useEffect(() => { load() }, [filters.page, filters.sort, filters.dir, userBranchId])

  const setFilter = (patch) => setFilters(f => ({ ...f, ...patch }))
  const setSort = (col) => setFilters(f => ({ ...f, sort: col, dir: f.sort === col && f.dir === 'asc' ? 'desc' : 'asc' }))

  const download = async (type) => {
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([k, v]) => {
      if (k === 'status' && activeTab === 'expenses') return
      if (k !== 'page' && k !== 'sort' && k !== 'dir' && v !== '' && v !== null && v !== undefined) params.set(k, v)
    })
    
    const path = activeTab === 'transactions' 
        ? `/reports/export/${type}` 
        : `/reports/export/expenses/${type}`
    
    const filename = activeTab === 'transactions' 
        ? `laporan-transaksi.${type === 'xlsx' ? 'xlsx' : type}` 
        : `laporan-pengeluaran.${type === 'xlsx' ? 'xlsx' : type}`

    const res = await fetch(`${API_URL}${path}?` + params.toString(), {
      headers: { ...(localStorage.getItem('token') ? { Authorization: `Bearer ${localStorage.getItem('token')}` } : {}) }
    })
    if (res.ok) {
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    }
  }

  const statusLabel = useMemo(() => ({
    received: 'Diterima',
    washing: 'Cuci',
    drying: 'Pengeringan',
    ironing: 'Setrika',
    ready: 'Siap',
    picked_up: 'Diambil',
  }), [])

  return (
    <div className="space-y-6">
      <div className="flex gap-4 border-b border-gray-200 dark:border-gray-700">
        <button 
            className={`pb-2 px-1 ${activeTab === 'transactions' ? 'border-b-2 border-blue-600 text-blue-600 font-semibold' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}
            onClick={() => setActiveTab('transactions')}
        >
            Laporan Transaksi
        </button>
        <button 
            className={`pb-2 px-1 ${activeTab === 'expenses' ? 'border-b-2 border-blue-600 text-blue-600 font-semibold' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}
            onClick={() => setActiveTab('expenses')}
        >
            Laporan Pengeluaran
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="font-semibold">{activeTab === 'transactions' ? 'Filter Transaksi' : 'Filter Pengeluaran'}</div>
        </div>
        <div className="p-4 grid md:grid-cols-4 gap-3">
          <input type="date" className="border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700" value={filters.start} onChange={(e) => setFilter({ start: e.target.value })} />
          <input type="date" className="border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700" value={filters.end} onChange={(e) => setFilter({ end: e.target.value })} />
          {!userBranchId && (
            <select className="border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700" value={filters.branch_id} onChange={(e) => setFilter({ branch_id: e.target.value })}>
              <option value="">Semua Cabang</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          )}
          
          {activeTab === 'transactions' && (
            <select className="border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700" value={filters.status} onChange={(e) => setFilter({ status: e.target.value })}>
                {statusOptions.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          )}
          
          <input 
            className={`border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700 ${activeTab === 'expenses' ? 'md:col-span-1' : 'md:col-span-2'}`} 
            placeholder={activeTab === 'transactions' ? "Cari nama / invoice" : "Cari kategori / deskripsi"} 
            value={filters.q} 
            onChange={(e) => setFilter({ q: e.target.value })} 
            onKeyDown={(e) => e.key === 'Enter' && load()} 
          />
          
          <button className="px-3 py-2 rounded bg-blue-600 text-white" onClick={load}>Terapkan</button>
          
          <div className="flex gap-2 md:col-span-2">
            <button className="px-3 py-2 rounded border dark:border-gray-600" onClick={() => download('csv')}>Ekspor CSV</button>
            <button className="px-3 py-2 rounded border dark:border-gray-600" onClick={() => download('xlsx')}>Ekspor Excel</button>
            <button className="px-3 py-2 rounded border dark:border-gray-600" onClick={() => download('pdf')}>Ekspor PDF</button>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                {activeTab === 'transactions' ? (
                    [
                    { key: 'code', label: 'Kode' },
                    { key: 'created_at', label: 'Tanggal' },
                    { key: 'customer', label: 'Pelanggan' },
                    { key: 'branch', label: 'Cabang' },
                    { key: 'service', label: 'Layanan' },
                    { key: 'amount', label: 'Jumlah' },
                    { key: 'total_price', label: 'Total' },
                    { key: 'status', label: 'Status' },
                    ].map(col => (
                    <th key={col.key} className="text-left p-3 cursor-pointer" onClick={() => setSort(col.key === 'service' || col.key === 'amount' || col.key === 'customer' || col.key === 'branch' ? 'created_at' : col.key)}>
                        {col.label}{filters.sort === col.key ? (filters.dir === 'asc' ? ' ▲' : ' ▼') : ''}
                    </th>
                    ))
                ) : (
                    [
                    { key: 'expense_date', label: 'Tanggal' },
                    { key: 'category', label: 'Kategori' },
                    { key: 'description', label: 'Deskripsi' },
                    { key: 'amount', label: 'Nominal' },
                    { key: 'branch', label: 'Cabang' },
                    { key: 'creator', label: 'Dibuat Oleh' },
                    ].map(col => (
                    <th key={col.key} className="text-left p-3 cursor-pointer" onClick={() => setSort(col.key === 'branch' || col.key === 'creator' ? 'expense_date' : col.key)}>
                        {col.label}{filters.sort === col.key ? (filters.dir === 'asc' ? ' ▲' : ' ▼') : ''}
                    </th>
                    ))
                )}
              </tr>
            </thead>
            <tbody>
              {data.data.map(item => {
                if (activeTab === 'transactions') {
                    const t = item
                    const unit = t.service_type?.pricing_unit === 'kg' ? `${t.weight} kg` : `${t.quantity} item`
                    return (
                    <tr key={t.id} className="border-t border-gray-200 dark:border-gray-700">
                        <td className="p-3">{t.code}</td>
                        <td className="p-3">{new Date(t.created_at).toLocaleString('id-ID')}</td>
                        <td className="p-3">{t.customer?.name}</td>
                        <td className="p-3">{t.branch?.name}</td>
                        <td className="p-3">{t.service_type?.name}</td>
                        <td className="p-3">{unit}</td>
                        <td className="p-3">Rp {Number(t.total_price).toLocaleString('id-ID')}</td>
                        <td className="p-3">{statusLabel[t.status] || t.status}</td>
                    </tr>
                    )
                } else {
                    const e = item
                    return (
                        <tr key={e.id} className="border-t border-gray-200 dark:border-gray-700">
                            <td className="p-3">{new Date(e.expense_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</td>
                            <td className="p-3">{e.category}</td>
                            <td className="p-3 max-w-xs truncate">{e.description || '-'}</td>
                            <td className="p-3">Rp {Number(e.amount).toLocaleString('id-ID')}</td>
                            <td className="p-3">{e.branch?.name}</td>
                            <td className="p-3">{e.creator?.name}</td>
                        </tr>
                    )
                }
              })}
              {data.data.length === 0 && <tr><td className="p-4 text-gray-500 dark:text-gray-400" colSpan="8">Tidak ada data.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="p-3 flex justify-between items-center border-t border-gray-200 dark:border-gray-700 text-sm">
          <div>Halaman {data.current_page} dari {data.last_page}</div>
          <div className="space-x-2">
            <button className="px-3 py-1 rounded border dark:border-gray-600" disabled={filters.page <= 1} onClick={() => setFilter({ page: filters.page - 1 })}>Sebelumnya</button>
            <button className="px-3 py-1 rounded border dark:border-gray-600" disabled={filters.page >= data.last_page} onClick={() => setFilter({ page: filters.page + 1 })}>Berikutnya</button>
          </div>
        </div>
      </div>
    </div>
  )
}
