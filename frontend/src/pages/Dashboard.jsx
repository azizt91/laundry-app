import { useEffect, useMemo, useState } from 'react'
import { Bar, Line } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Tooltip, Legend } from 'chart.js'
ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Tooltip, Legend)

import { apiFetch } from '../lib/api'
import { getCache, setCache } from '../lib/cache'
import SkeletonCards from '../components/SkeletonCards'
import SkeletonTable from '../components/SkeletonTable'
import EmptyState from '../components/EmptyState'

export default function Dashboard() {
  const [range, setRange] = useState('today')
  const [custom, setCustom] = useState({ start: '', end: '' })
  const [branches, setBranches] = useState([])
  const [branchId, setBranchId] = useState('')
  const [summary, setSummary] = useState({ today_count: 0, today_revenue: 0, month_count: 0, month_revenue: 0 })
  const [statusBreakdown, setStatusBreakdown] = useState([])
  const [revenuePerDay, setRevenuePerDay] = useState([])
  const [txPerBranch, setTxPerBranch] = useState([])
  const [recent, setRecent] = useState([])
  const [loading, setLoading] = useState(true)
  const [scopeChecked, setScopeChecked] = useState(false)

  const [userBranch, setUserBranch] = useState(null)

  const loadBranches = async () => {
    const cached = getCache('branches')
    if (cached) setBranches(cached)
    const data = await apiFetch('/branches')
    setBranches(data || [])
    if (data) setCache('branches', data)
  }

  const checkUserScope = async () => {
    try {
      const me = await apiFetch('/me')
      const branchId = me?.branch_id || me?.user?.branch_id
      const roles = me?.roles || me?.user?.roles || (Array.isArray(me?.user?.role) ? me.user.role : me?.role ? [me.role] : [])
      const role = Array.isArray(roles) ? roles[0] : roles

      // If user has a branch and is restricted
      if (branchId && (role === 'Branch Admin' || role === 'Cashier')) {
        setBranchId(branchId)
        setUserBranch(branchId)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setScopeChecked(true)
    }
  }

  const load = async () => {
    if (!scopeChecked) return
    const qs = new URLSearchParams()
    qs.set('range', range)
    if (branchId) qs.set('branch_id', branchId)
    if (range === 'custom') {
      if (custom.start) qs.set('start', custom.start)
      if (custom.end) qs.set('end', custom.end)
    }
    setLoading(true)
    try {
      const data = await apiFetch('/dashboard?' + qs.toString())
      if (data) {
        setSummary(data.summary || {})
        setStatusBreakdown(data.breakdown_status || [])
        setRevenuePerDay(data.revenue_per_day || [])
        setTxPerBranch(data.transactions_per_branch || [])
        setRecent(data.recent || [])
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadBranches(); checkUserScope(); }, [])
  useEffect(() => { 
    if (scopeChecked) load() 
  }, [range, custom.start, custom.end, branchId, scopeChecked])

  const statusMap = {
    received: 'Diterima',
    washing: 'Cuci',
    drying: 'Pengeringan',
    ironing: 'Setrika',
    ready: 'Siap',
    picked_up: 'Diambil',
    canceled: 'Dibatalkan',
  }

  const barRevenueData = useMemo(() => ({
    labels: revenuePerDay.map(r => r.date),
    datasets: [{ label: 'Pendapatan (Rp)', data: revenuePerDay.map(r => Number(r.revenue)), backgroundColor: '#2563eb' }],
  }), [revenuePerDay])

  const lineRevenueData = barRevenueData

  const txPerBranchData = useMemo(() => ({
    labels: txPerBranch.map(b => b.branch_name),
    datasets: [{ label: 'Jumlah Transaksi', data: txPerBranch.map(b => Number(b.count)), backgroundColor: '#16a34a' }],
  }), [txPerBranch])

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center gap-4">
        <div className="flex flex-wrap gap-2">
          {['today', 'week', 'month'].map(r => (
            <button key={r} className={`whitespace-nowrap px-4 py-2 rounded-lg border dark:border-gray-600 transition-all ${range === r ? 'bg-blue-600 text-white border-transparent shadow shadow-blue-200' : 'bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700'}`} onClick={() => setRange(r)}>
              {r === 'today' ? 'Hari Ini' : r === 'week' ? 'Minggu Ini' : 'Bulan Ini'}
            </button>
          ))}
          <button className={`whitespace-nowrap px-4 py-2 rounded-lg border dark:border-gray-600 transition-all ${range === 'custom' ? 'bg-blue-600 text-white border-transparent shadow shadow-blue-200' : 'bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700'}`} onClick={() => setRange('custom')}>Custom</button>
        </div>

        {range === 'custom' && (
          <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0">
            <input type="date" className="border rounded-lg px-3 py-2 dark:bg-gray-900 dark:border-gray-700" value={custom.start} onChange={(e) => setCustom({ ...custom, start: e.target.value })} />
            <span className="text-gray-400">-</span>
            <input type="date" className="border rounded-lg px-3 py-2 dark:bg-gray-900 dark:border-gray-700" value={custom.end} onChange={(e) => setCustom({ ...custom, end: e.target.value })} />
          </div>
        )}

        <div className="md:ml-auto w-full md:w-auto">
          {userBranch ? (
            <div className="px-3 py-2 rounded bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border dark:border-gray-600 w-full md:w-auto text-center md:text-left">
              {branches.find(b => b.id == userBranch)?.name || 'Cabang Anda'}
            </div>
          ) : (
            <select className="border rounded-lg px-3 py-2 dark:bg-gray-900 dark:border-gray-700 w-full md:w-auto" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">Semua Cabang</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          )}
        </div>
      </div>

      {loading ? (
        <SkeletonCards count={4} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 md:gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-4">
            <div className="text-xs md:text-sm text-gray-500 dark:text-gray-400 mb-1">Transaksi</div>
            <div className="text-xl md:text-2xl font-bold">{summary.today_count}</div>
            <div className="text-xs text-blue-600 mt-1">Hari Ini</div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-4">
            <div className="text-xs md:text-sm text-gray-500 dark:text-gray-400 mb-1">Pendapatan</div>
            <div className="text-xl md:text-2xl font-bold truncate">Rp {Number(summary.today_revenue || 0).toLocaleString('id-ID')}</div>
            <div className="text-xs text-green-600 mt-1">Hari Ini</div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-4">
            <div className="text-xs md:text-sm text-gray-500 dark:text-gray-400 mb-1">Transaksi</div>
            <div className="text-xl md:text-2xl font-bold">{summary.month_count}</div>
            <div className="text-xs text-blue-600 mt-1">Bulan Ini</div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-4">
            <div className="text-xs md:text-sm text-gray-500 dark:text-gray-400 mb-1">Pendapatan</div>
            <div className="text-xl md:text-2xl font-bold truncate">Rp {Number(summary.month_revenue || 0).toLocaleString('id-ID')}</div>
            <div className="text-xs text-green-600 mt-1">Bulan Ini</div>
          </div>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
          <div className="font-semibold mb-2">Grafik Pendapatan per Hari</div>
          <div className="h-64">
            <Bar data={barRevenueData} options={{ maintainAspectRatio: false, responsive: true }} />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
          <div className="font-semibold mb-2">Tren Pendapatan Harian</div>
          <div className="h-64">
            <Line data={lineRevenueData} options={{ maintainAspectRatio: false, responsive: true }} />
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 p-4">
          <div className="font-semibold mb-2">Jumlah Transaksi per Status</div>
          <div className="space-y-2">
            {Object.entries(statusMap).map(([key, label]) => {
              const found = statusBreakdown.find(s => s.status === key)
              return (
                <div key={key} className="flex justify-between">
                  <div>{label}</div>
                  <div className="font-semibold">{found ? found.count : 0}</div>
                </div>
              )
            })}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 overflow-hidden">
          <div className="font-semibold mb-2">Jumlah Transaksi per Cabang</div>
          <div className="h-64 relative w-full">
            <Bar data={txPerBranchData} options={{ maintainAspectRatio: false, responsive: true }} />
          </div>
        </div>
      </div>

      {loading ? (
        <SkeletonTable rows={6} />
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 overflow-hidden w-full">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <div className="font-semibold">Transaksi Terbaru</div>
          </div>
          <div className="overflow-x-auto w-full">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="text-left p-3">Kode</th>
                  <th className="text-left p-3">Pelanggan</th>
                  <th className="text-left p-3">Cabang</th>
                  <th className="text-left p-3">Layanan</th>
                  <th className="text-left p-3">Jumlah</th>
                  <th className="text-left p-3">Total</th>
                  <th className="text-left p-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map(t => {
                  const unit = t.service_type?.pricing_unit === 'kg' ? `${t.weight} kg` : `${t.quantity} item`
                  const statusLabel = statusMap[t.status] || t.status
                  return (
                    <tr key={t.id} className="border-t border-gray-200 dark:border-gray-700">
                      <td className="p-3">{t.code}</td>
                      <td className="p-3">{t.customer?.name}</td>
                      <td className="p-3">{t.branch?.name}</td>
                      <td className="p-3">{t.service_type?.name}</td>
                      <td className="p-3">{unit}</td>
                      <td className="p-3">Rp {Number(t.total_price).toLocaleString('id-ID')}</td>
                      <td className="p-3">{statusLabel}</td>
                    </tr>
                  )
                })}
                {recent.length === 0 && (
                  <tr>
                    <td className="p-4" colSpan="7">
                      <EmptyState
                        icon="🧾"
                        title="Belum ada transaksi"
                        description="Tambahkan transaksi untuk mulai melihat data terbaru."
                        actionLabel="Tambah Transaksi"
                        actionHref="/transaksi"
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
