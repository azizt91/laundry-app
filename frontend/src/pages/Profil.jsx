import { useState, useEffect } from 'react'
import { apiFetch } from '../lib/api'

export default function Profil() {
    const [form, setForm] = useState({
        name: '',
        email: '',
        password: '',
        password_confirmation: ''
    })
    const [loading, setLoading] = useState(false)
    const [initialLoading, setInitialLoading] = useState(true)

    useEffect(() => {
        const load = async () => {
            try {
                const res = await apiFetch('/me')
                if (res) {
                    setForm(prev => ({
                        ...prev,
                        name: res.name || res.user?.name || '',
                        email: res.email || res.user?.email || ''
                    }))
                }
            } catch (e) {
                console.error(e)
            } finally {
                setInitialLoading(false)
            }
        }
        load()
    }, [])

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (form.password && form.password !== form.password_confirmation) {
            alert('Konfirmasi password tidak cocok')
            return
        }

        setLoading(true)
        try {
            await apiFetch('/profile', {
                method: 'PUT',
                body: JSON.stringify(form)
            })
            window.dispatchEvent(new CustomEvent('app:toast', { detail: { type: 'success', message: 'Profil berhasil diperbarui' } }))
            // Clear password fields
            setForm(prev => ({ ...prev, password: '', password_confirmation: '' }))
        } catch (e) {
            alert(e.message || 'Gagal memperbarui profil')
        } finally {
            setLoading(false)
        }
    }

    if (initialLoading) return <div className="p-8">Memuat data...</div>

    return (
        <div className="max-w-xl mx-auto">
            <h1 className="text-2xl font-bold mb-6">Profil Saya</h1>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow border dark:border-gray-700 p-6">
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Nama Lengkap</label>
                        <input
                            required
                            className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                            value={form.name}
                            onChange={e => setForm({ ...form, name: e.target.value })}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1">Email</label>
                        <input
                            required
                            type="email"
                            className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                            value={form.email}
                            onChange={e => setForm({ ...form, email: e.target.value })}
                        />
                    </div>

                    <div className="pt-4 border-t dark:border-gray-700">
                        <h3 className="font-semibold mb-3 text-gray-700 dark:text-gray-300">Ganti Password (Opsional)</h3>
                        <div className="space-y-3">
                            <div>
                                <label className="block text-sm font-medium mb-1">Password Baru</label>
                                <input
                                    type="password"
                                    className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                                    value={form.password}
                                    onChange={e => setForm({ ...form, password: e.target.value })}
                                    placeholder="Kosongkan jika tidak ingin mengganti"
                                />
                            </div>

                            {form.password && (
                                <div>
                                    <label className="block text-sm font-medium mb-1">Konfirmasi Password Baru</label>
                                    <input
                                        type="password"
                                        required={!!form.password}
                                        className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                                        value={form.password_confirmation}
                                        onChange={e => setForm({ ...form, password_confirmation: e.target.value })}
                                    />
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="pt-4 flex justify-end">
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 font-medium"
                        >
                            {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
