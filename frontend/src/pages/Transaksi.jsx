import { useEffect, useState } from 'react'
import { apiFetch } from '../lib/api'
import ReceiptPreview from '../components/ReceiptPreview'

export default function HistoriTransaksi() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)

  // Filters
  const [range, setRange] = useState('today') // today, week, month
  const [search, setSearch] = useState('')
  const [branchFilter, setBranchFilter] = useState('')
  const [previewTx, setPreviewTx] = useState(null)
  const [receiptSettings, setReceiptSettings] = useState({})
  const [statusFilter, setStatusFilter] = useState('')

  // Cache data
  const [branches, setBranches] = useState([])
  const [serviceTypes, setServiceTypes] = useState([])
  const [user, setUser] = useState(null)

  useEffect(() => {
    // Initial Load branches, user, and service types
    apiFetch('/branches').then(res => setBranches(res || []))
    apiFetch('/service-types').then(res => setServiceTypes(res || []))
    apiFetch('/me').then(res => {
        if (res) {
            const role = res.role || res.user?.role || (Array.isArray(res.roles) ? res.roles[0] : '')
            setUser({ ...res, role })
        }
    })
  }, [])

  useEffect(() => {
    const load = async () => {
      setLoading(true)

      // ...

      try {
        const res = await apiFetch('/transactions')
        if (res?.data) {
          let data = res.data

          // Client-side Filtering (Robust enough for small data)
          const now = new Date()
          data = data.filter(item => {
            const date = new Date(item.created_at)
            if (range === 'today') {
              return date.toDateString() === now.toDateString()
            } else if (range === 'week') {
              const oneWeekAgo = new Date()
              oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)
              return date >= oneWeekAgo
            } else if (range === 'month') {
              return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()
            }
            return true
          })

          if (search) {
            const s = search.toLowerCase()
            data = data.filter(item =>
              item.code.toLowerCase().includes(s) ||
              item.customer?.name.toLowerCase().includes(s)
            )
          }

          if (branchFilter) {
            data = data.filter(item => item.branch_id === Number(branchFilter))
          }

          if (statusFilter) {
            data = data.filter(item => item.status === statusFilter)
          }

          // Sort Descending
          data.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))

          setItems(data)
        }
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [range, search, statusFilter, branchFilter]) // Reload when filters change

  const handlePrint = async (transaction) => {
    // Duplicate logic from POS/Transaksi to fetch settings
    try {
      const res = await apiFetch(`/receipt-settings/${transaction.branch_id}`, { skipLoading: true })
      if (res) {
        setReceiptSettings(res)
        setPreviewTx(transaction)
      }
    } catch (e) { }
  }

  const STATUS_LABELS = {
    'received': 'Diterima',
    'washing': 'Cuci',
    'drying': 'Pengeringan',
    'ironing': 'Setrika',
    'ready': 'Siap',
    'picked_up': 'Diambil',
    'cancelled': 'Dibatalkan'
  }

  // Edit Modal State
  const [editTx, setEditTx] = useState(null)
  const [editForm, setEditForm] = useState({ items: [], notes: '' })

  const handleEdit = (tx) => {
    setEditTx(tx)
    
    // Support legacy (single item) and new (multi-item)
    let items = []
    if (tx.details && tx.details.length > 0) {
        items = tx.details.map(d => ({
            id: d.id,
            service_type_id: d.service_type_id,
            service_name: d.service_type?.name || 'Layanan',
            pricing_unit: d.service_type?.pricing_unit || 'kg',
            weight: d.service_type?.pricing_unit === 'kg' ? d.quantity : 0,
            quantity: d.service_type?.pricing_unit === 'item' ? d.quantity : 0,
        }))
    } else {
        // Fallback for legacy
        items = [{
            id: null, // New detail will be created
            service_type_id: tx.service_type_id,
            service_name: tx.service_type?.name || 'Layanan',
            pricing_unit: tx.service_type?.pricing_unit || 'kg',
            weight: tx.weight || 0,
            quantity: tx.quantity || 0
        }]
    }

    setEditForm({
      items: items,
      notes: tx.notes || ''
    })
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    if (!editTx) return

    try {
      const payload = {
        items: editForm.items.map(item => ({
            service_type_id: item.service_type_id,
            weight: item.pricing_unit === 'kg' ? Number(item.weight) : null,
            quantity: item.pricing_unit === 'item' ? Number(item.quantity) : null
        })),
        notes: editForm.notes
      }

      await apiFetch(`/transactions/${editTx.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      })

      window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'success', message: 'Transaksi diperbarui' } }))
      setEditTx(null)
      window.location.reload()
    } catch (e) {
      console.error(e)
      alert(e.message || 'Gagal update')
    }
  }

  const handleCancel = async (tx) => {
    if (!confirm('Yakin batalkan transaksi ini? Stok tidak akan dikembalikan (karena ini jasa).')) return
    try {
      await apiFetch(`/transactions/${tx.id}/status`, {
        method: 'POST',
        body: JSON.stringify({ status: 'cancelled' })
      })
      window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'success', message: 'Transaksi Dibatalkan' } }))
      window.location.reload()
    } catch (e) {
      console.error("Cancel Error:", e)
      alert('Gagal membatalkan: ' + (e.message || 'Unknown error'))
    }
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
      {/* Header & Filters */}
      <div className="p-4 md:p-6 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-xl font-bold mb-4">Histori Transaksi</h2>
        <div className="flex flex-col gap-4">
          <div className="flex overflow-x-auto pb-2 md:pb-0 gap-2 no-scrollbar">
            {['today', 'week', 'month'].map(r => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`whitespace-nowrap px-4 py-2 text-sm font-medium rounded-lg border transition-colors ${range === r ? 'bg-blue-600 text-white border-transparent' : 'bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600'}`}
              >
                {r === 'today' ? 'Hari Ini' : r === 'week' ? 'Minggu Ini' : 'Bulan Ini'}
              </button>
            ))}
          </div>

          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1">
              <input
                className="w-full border rounded-lg px-3 py-2 dark:bg-gray-900 dark:border-gray-600"
                placeholder="Cari Invoice / Pelanggan..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <select
              className="border rounded-lg px-3 py-2 dark:bg-gray-900 dark:border-gray-600 w-full md:w-auto"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="">Semua Status</option>
              {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>

            {/* Debug Role */}
            {/* <div className="hidden">{JSON.stringify(user)}</div> */}

            {(user?.role?.toLowerCase() === 'owner' || user?.roles?.includes('Owner')) && (
              <select
                className="border rounded-lg px-3 py-2 dark:bg-gray-900 dark:border-gray-600 w-full md:w-auto"
                value={branchFilter}
                onChange={e => setBranchFilter(e.target.value)}
              >
                <option value="">Semua Cabang</option>
                {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 dark:bg-gray-700 text-gray-500 uppercase tracking-wider font-semibold">
            <tr>
              <th className="text-left p-4">Kode</th>
              <th className="text-left p-4">Tanggal</th>
              <th className="text-left p-4">Pelanggan</th>
              <th className="text-left p-4">Cabang</th>
              <th className="text-left p-4">Layanan</th>
              <th className="text-right p-4">Total</th>
              <th className="text-center p-4">Status</th>
              <th className="text-center p-4">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {items.map(t => (
              <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <td className="p-4 font-mono font-medium">{t.code}</td>
                <td className="p-4 text-gray-500">{new Date(t.created_at).toLocaleString('id-ID')}</td>
                <td className="p-4 font-medium">{t.customer?.name}</td>
                <td className="p-4 text-gray-500">{t.branch?.name}</td>
                <td className="p-4">
                  {t.details && t.details.length > 0 ? (
                    <div className="space-y-2">
                        {t.details.map((d, i) => (
                            <div key={i} className="leading-tight">
                                <div className="font-medium">{d.service_type?.name}</div>
                                <div className="text-xs text-gray-400">
                                    {Number(d.quantity).toLocaleString('id-ID')} {d.service_type?.pricing_unit}
                                </div>
                            </div>
                        ))}
                    </div>
                  ) : (
                    <>
                        <div className="font-medium">{t.service_type?.name}</div>
                        <div className="text-xs text-gray-400">
                            {t.service_type?.pricing_unit === 'kg' ? `${t.weight} kg` : `${t.quantity} item`}
                        </div>
                    </>
                  )}
                  {t.notes && <div className="text-xs italic text-gray-500 mt-1 border-t pt-1">"{t.notes}"</div>}
                </td>
                <td className="p-4 text-right font-bold">Rp {Number(t.total_price).toLocaleString('id-ID')}</td>
                <td className="p-4 text-center">
                  <select
                    value={t.status}
                    disabled={t.status === 'cancelled'}
                    onChange={async (e) => {
                      const newStatus = e.target.value
                      if (!confirm('Ubah status transaksi ini?')) return

                      // Optimsitic UI Update
                      const oldStatus = t.status
                      setItems(prev => prev.map(item => item.id === t.id ? { ...item, status: newStatus } : item))

                      try {
                        await apiFetch(`/transactions/${t.id}/status`, {
                          method: 'POST',
                          body: JSON.stringify({ status: newStatus }),
                          skipLoading: true
                        })
                        window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'success', message: 'Status berhasil diperbarui' } }))
                      } catch (err) {
                        console.error('Update Failed:', err)
                        // Revert on failure
                        setItems(prev => prev.map(item => item.id === t.id ? { ...item, status: oldStatus } : item))
                        window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'error', message: 'Gagal update status' } }))
                      }
                    }}
                    className={`px-2 py-1 rounded text-xs font-bold border-0 cursor-pointer 
                      ${t.status === 'picked_up' ? 'bg-green-100 text-green-800' :
                        t.status === 'ready' ? 'bg-blue-100 text-blue-800' :
                          t.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                            'bg-yellow-100 text-yellow-800'
                      } dark:bg-gray-700 dark:text-gray-200`}
                  >
                    {Object.entries(STATUS_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </td>
                <td className="p-4 text-center space-x-2">
                  <button
                    onClick={() => handlePrint(t)}
                    className="text-gray-500 hover:text-blue-600"
                    title="Cetak Ulang Struk"
                  >
                    🖨️
                  </button>
                  {t.status === 'received' && (
                    <>
                      <button
                        onClick={() => handleEdit(t)}
                        className="text-blue-500 hover:text-blue-700"
                        title="Edit"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => handleCancel(t)}
                        className="text-red-500 hover:text-red-700"
                        title="Batalkan"
                      >
                        🚫
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan="8" className="p-8 text-center text-gray-500">Tidak ada data transaksi.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {previewTx && (
        <ReceiptPreview
          transaction={previewTx}
          settings={receiptSettings}
          onClose={() => setPreviewTx(null)}
        />
      )}

      {/* Edit Modal */}
      {editTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-lg">
            <h3 className="text-lg font-bold mb-4">Edit Transaksi {editTx.code}</h3>
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                  {editForm.items.map((item, idx) => (
                      <div key={idx} className="p-3 border rounded dark:border-gray-700 bg-gray-50 dark:bg-gray-900 relative">
                          <div className="flex justify-between items-start mb-2 gap-2">
                              <div className="flex-1">
                                  <label className="block text-xs text-gray-500 mb-1">Layanan</label>
                                  <select 
                                    className="w-full border rounded px-2 py-1 text-sm dark:bg-gray-800 dark:border-gray-600"
                                    value={item.service_type_id}
                                    onChange={(e) => {
                                        const service = serviceTypes.find(s => s.id === Number(e.target.value))
                                        if (service) {
                                            const newItems = [...editForm.items]
                                            newItems[idx] = {
                                                ...newItems[idx],
                                                service_type_id: service.id,
                                                service_name: service.name,
                                                pricing_unit: service.pricing_unit,
                                                weight: 0,
                                                quantity: 0
                                            }
                                            setEditForm({ ...editForm, items: newItems })
                                        }
                                    }}
                                  >
                                    <option value="">Pilih Layanan</option>
                                    {serviceTypes.map(s => (
                                        <option key={s.id} value={s.id}>{s.name} ({s.pricing_unit})</option>
                                    ))}
                                  </select>
                              </div>
                              {editForm.items.length > 1 && (
                                  <button 
                                    type="button"
                                    onClick={() => {
                                        const newItems = editForm.items.filter((_, i) => i !== idx)
                                        setEditForm({ ...editForm, items: newItems })
                                    }}
                                    className="text-red-500 hover:text-red-700 text-xl font-bold px-1"
                                    title="Hapus Item"
                                  >
                                      &times;
                                  </button>
                              )}
                          </div>

                          {item.pricing_unit === 'kg' ? (
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">Berat (Kg)</label>
                              <input
                                type="number" step="0.01" min="0"
                                className="w-full border rounded px-2 py-1 text-sm dark:bg-gray-800 dark:border-gray-600"
                                value={item.weight}
                                onChange={e => {
                                    const newItems = [...editForm.items]
                                    newItems[idx].weight = e.target.value
                                    setEditForm({ ...editForm, items: newItems })
                                }}
                              />
                            </div>
                          ) : (
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">Jumlah (Item)</label>
                              <input
                                type="number" min="0"
                                className="w-full border rounded px-2 py-1 text-sm dark:bg-gray-800 dark:border-gray-600"
                                value={item.quantity}
                                onChange={e => {
                                    const newItems = [...editForm.items]
                                    newItems[idx].quantity = e.target.value
                                    setEditForm({ ...editForm, items: newItems })
                                }}
                              />
                            </div>
                          )}
                      </div>
                  ))}
                  
                  <button
                    type="button"
                    onClick={() => {
                        if (serviceTypes.length === 0) return;
                        const defaultService = serviceTypes[0];
                        setEditForm({
                            ...editForm,
                            items: [
                                ...editForm.items,
                                {
                                    id: null,
                                    service_type_id: defaultService.id,
                                    service_name: defaultService.name,
                                    pricing_unit: defaultService.pricing_unit,
                                    weight: 0,
                                    quantity: 0
                                }
                            ]
                        })
                    }}
                    className="w-full py-2 border-2 border-dashed border-gray-300 rounded text-gray-500 hover:border-blue-500 hover:text-blue-500 transition-colors text-sm font-medium"
                  >
                    + Tambah Layanan Lain
                  </button>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Catatan</label>
                <textarea
                  className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                  rows="2"
                  value={editForm.notes}
                  onChange={e => setEditForm({ ...editForm, notes: e.target.value })}
                />
              </div>
              <div className="flex gap-2 justify-end">
                <button type="button" onClick={() => setEditTx(null)} className="px-4 py-2 rounded border dark:border-gray-600">Batal</button>
                <button type="submit" className="px-4 py-2 rounded bg-blue-600 text-white">Simpan Perubahan</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
