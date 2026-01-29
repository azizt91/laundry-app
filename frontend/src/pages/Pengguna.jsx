import { useEffect, useState } from 'react'
import { apiFetch } from '../lib/api'
import SkeletonTable from '../components/SkeletonTable'
import LoadingOverlay from '../components/LoadingOverlay'

const ROLES = ['Owner', 'Branch Admin', 'Cashier']
const MENUS = [
    { id: '/transaksi', label: 'Histori Transaksi' },
    { id: '/layanan', label: 'Layanan' },
    { id: '/harga', label: 'Harga' },
    { id: '/laporan', label: 'Laporan' }
]

export default function Pengguna() {
    const [users, setUsers] = useState([])
    const [branches, setBranches] = useState([])
    const [currentUser, setCurrentUser] = useState(null)
    const [loading, setLoading] = useState(true)
    const [modalOpen, setModalOpen] = useState(false)
    const [processing, setProcessing] = useState(false)
    const [error, setError] = useState('')

    const [form, setForm] = useState({
        id: null,
        name: '',
        email: '',
        password: '',
        role: 'Cashier',
        branch_id: '',
        menu_permissions: []
    })

    const load = async () => {
        try {
            const [u, b, me] = await Promise.all([
                apiFetch('/users'),
                apiFetch('/branches'),
                apiFetch('/me')
            ])
            setUsers(u || [])
            setBranches(b || [])
            setCurrentUser(me)
        } catch (e) {
            console.error(e)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        load()
    }, [])

    // Helper to safely get role
    const getMyRole = () => {
        if (!currentUser) return ''
        // Handle various response structures
        const user = currentUser.user || currentUser
        if (user.roles && user.roles.length > 0) return user.roles[0].name || user.roles[0]
        return user.role || ''
    }

    // Helper to safely get branch_id
    const getMyBranchId = () => {
        if (!currentUser) return ''
        const user = currentUser.user || currentUser
        return user.branch_id
    }

    const myRole = getMyRole()
    const isBranchAdmin = myRole === 'Branch Admin'

    const handleEdit = (user) => {
        setForm({
            id: user.id,
            name: user.name,
            email: user.email,
            password: '',
            role: user.role,
            branch_id: user.branch_id || '',
            menu_permissions: user.menu_permissions || []
        })
        setModalOpen(true)
    }

    const handleAdd = () => {
        const myBranchId = getMyBranchId()
        setForm({
            id: null,
            name: '',
            email: '',
            password: '',
            role: 'Cashier',
            branch_id: isBranchAdmin ? myBranchId : (branches[0]?.id || ''),
            menu_permissions: []
        })
        setModalOpen(true)
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setProcessing(true)
        setError('')

        try {
            const url = form.id ? `/users/${form.id}` : '/users'
            const method = form.id ? 'PUT' : 'POST'

            // Clean payload
            const payload = { ...form }
            if (!payload.password) delete payload.password // Don't send empty password on edit
            if (payload.role !== 'Cashier') delete payload.menu_permissions
            if (payload.branch_id === '') payload.branch_id = null

            await apiFetch(url, {
                method,
                body: JSON.stringify(payload)
            })

            window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'success', message: 'Pengguna berhasil disimpan.' } }))
            setModalOpen(false)
            load()
        } catch (err) {
            setError(err.message || 'Gagal menyimpan pengguna')
            window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'error', message: 'Gagal menyimpan data.' } }))
        } finally {
            setProcessing(false)
        }
    }

    const handleDelete = async (id) => {
        if (!confirm('Hapus pengguna ini?')) return
        try {
            await apiFetch(`/users/${id}`, { method: 'DELETE' })
            window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'success', message: 'Pengguna dihapus' } }))
            load()
        } catch (e) {
            alert(e.message)
        }
    }

    const togglePermission = (menuId) => {
        setForm(prev => {
            const current = prev.menu_permissions || []
            if (current.includes(menuId)) {
                return { ...prev, menu_permissions: current.filter(id => id !== menuId) }
            } else {
                return { ...prev, menu_permissions: [...current, menuId] }
            }
        })
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h2 className="text-xl font-bold text-gray-800 dark:text-white">Manajemen Pengguna</h2>
                <button
                    onClick={handleAdd}
                    className="w-full md:w-auto px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded shadow"
                >
                    + Tambah Pengguna
                </button>
            </div>

            {loading ? <SkeletonTable rows={5} /> : (
                <div className="bg-white dark:bg-gray-800 rounded shadow overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-gray-50 dark:bg-gray-700 border-b dark:border-gray-600">
                                <tr>
                                    <th className="p-4 font-medium text-gray-600 dark:text-gray-200">Nama</th>
                                    <th className="p-4 font-medium text-gray-600 dark:text-gray-200">Email</th>
                                    <th className="p-4 font-medium text-gray-600 dark:text-gray-200">Role</th>
                                    <th className="p-4 font-medium text-gray-600 dark:text-gray-200">Cabang</th>
                                    <th className="p-4 font-medium text-gray-600 dark:text-gray-200 text-center">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                {users.map(u => (
                                    <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 whitespace-nowrap">
                                        <td className="p-4 font-medium">{u.name}</td>
                                        <td className="p-4 text-gray-500">{u.email}</td>
                                        <td className="p-4">
                                            <span className={`px-2 py-1 rounded text-xs font-bold ${u.role === 'Owner' ? 'bg-purple-100 text-purple-800' :
                                                u.role === 'Branch Admin' ? 'bg-blue-100 text-blue-800' :
                                                    'bg-green-100 text-green-800'
                                                }`}>
                                                {u.role}
                                            </span>
                                        </td>
                                        <td className="p-4">{u.branch?.name || '-'}</td>
                                        <td className="p-4 text-center space-x-2">
                                            <button
                                                onClick={() => handleEdit(u)}
                                                className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded"
                                                title="Edit"
                                            >
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                                            </button>
                                            <button
                                                onClick={() => handleDelete(u.id)}
                                                className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded"
                                                title="Hapus"
                                            >
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Modal */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-lg overflow-hidden">
                        <form onSubmit={handleSubmit}>
                            <div className="p-4 border-b dark:border-gray-700 flex justify-between items-center">
                                <h3 className="font-bold text-lg">{form.id ? 'Edit Pengguna' : 'Tambah Pengguna'}</h3>
                                <button type="button" onClick={() => setModalOpen(false)} className="text-gray-500 hover:text-gray-700">&times;</button>
                            </div>

                            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                                {error && <div className="p-3 bg-red-100 text-red-700 rounded text-sm">{error}</div>}

                                <div>
                                    <label className="block text-sm font-medium mb-1">Nama Lengkap</label>
                                    <input required className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                                        value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-1">Email</label>
                                    <input required type="email" className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                                        value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-1">Password {form.id && '(Kosongkan jika tidak diganti)'}</label>
                                    <input type="password" className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                                        value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
                                        required={!form.id} minLength={6} />
                                </div>

                                {!isBranchAdmin && (
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Role</label>
                                        <select className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                                            value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                                            {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Cabang</label>
                                        <select className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                                            value={form.branch_id} onChange={e => setForm({ ...form, branch_id: e.target.value })}>
                                            <option value="">Semua Cabang (Global)</option>
                                            {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                                        </select>
                                    </div>
                                </div>
                                )}

                                {form.role === 'Cashier' && (
                                    <div className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded border dark:border-gray-600">
                                        <label className="block text-sm font-bold mb-2 text-gray-700 dark:text-gray-300">Hak Akses Menu (Kasir)</label>
                                        <div className="grid grid-cols-2 gap-2">
                                            {MENUS.map(m => (
                                                <label key={m.id} className="flex items-center space-x-2 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={form.menu_permissions.includes(m.id)}
                                                        onChange={() => togglePermission(m.id)}
                                                        className="rounded text-blue-600"
                                                    />
                                                    <span className="text-sm">{m.label}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="p-4 border-t dark:border-gray-700 flex justify-end space-x-2">
                                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded">Batal</button>
                                <button disabled={processing} type="submit" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50">
                                    {processing ? 'Menyimpan...' : 'Simpan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
