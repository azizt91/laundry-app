import { useState, useEffect } from 'react'
import { apiFetch, getImageUrl, API_URL } from '../lib/api'
import ReceiptPreview from '../components/ReceiptPreview'

export default function Settings() {
    const [branches, setBranches] = useState([])
    const [branchId, setBranchId] = useState('')
    const [loading, setLoading] = useState(false)
    const [saving, setSaving] = useState(false)
    const [userRole, setUserRole] = useState('')

    // Form State
    const [form, setForm] = useState({
        laundry_name: 'Laundry App',
        laundry_address: '',
        laundry_phone: '',
        header: '',
        footer: '',
        width: 58,
        show_logo: false,
        show_branch_name: true,
        logo_path: null
    })

    const [logoFile, setLogoFile] = useState(null)

    // Dummy transaction for preview
    const dummyTransaction = {
        code: 'INV-001-TEST',
        created_at: new Date().toISOString(),
        customer: { name: 'Pelanggan Info' },
        branch: branches.find(b => String(b.id) === String(branchId)) || { name: 'Nama Cabang' },
        service_type: { name: 'Cuci Komplit' },
        weight: 5,
        price_per_unit: 5000,
        total_price: 25000
    }

    useEffect(() => {
        const loadBranches = async () => {
            try {
                const [bRes, meRes] = await Promise.all([
                    apiFetch('/branches'),
                    apiFetch('/me')
                ])

                const myBranchId = meRes?.branch_id || meRes?.user?.branch_id
                
                // Get role more robustly
                let myRole = ''
                if (meRes?.roles && meRes.roles.length > 0) {
                     myRole = meRes.roles[0].name || meRes.roles[0]
                } else if (meRes?.user?.roles && meRes.user.roles.length > 0) {
                     myRole = meRes.user.roles[0].name || meRes.user.roles[0]
                } else {
                     myRole = meRes?.role || meRes?.user?.role || ''
                }
                
                setUserRole(myRole)

                let availableBranches = bRes || []

                // If restricted user, only show their branch
                if (myBranchId && (myRole === 'Branch Admin' || myRole === 'Cashier')) {
                    availableBranches = availableBranches.filter(b => String(b.id) === String(myBranchId))
                }

                setBranches(availableBranches)
                if (availableBranches.length > 0) setBranchId(availableBranches[0].id)
            } catch (e) {
                console.error(e)
            }
        }
        loadBranches()
    }, [])

    useEffect(() => {
        if (!branchId) return
        const loadSettings = async () => {
            setLoading(true)
            try {
                const res = await apiFetch(`/receipt-settings/${branchId}`)
                if (res) {
                    setForm(prev => ({ ...prev, ...res }))
                }
            } catch (e) {
                console.error(e)
            } finally {
                setLoading(false)
            }
        }
        loadSettings()
    }, [branchId])

    const handleSave = async (e) => {
        e.preventDefault()
        setSaving(true)
        const formData = new FormData()
        formData.append('branch_id', branchId)
        formData.append('laundry_name', form.laundry_name)
        formData.append('laundry_address', form.laundry_address || '')
        formData.append('laundry_phone', form.laundry_phone || '')
        formData.append('header', form.header || '')
        formData.append('footer', form.footer || '')
        formData.append('width', form.width)
        formData.append('show_logo', form.show_logo ? '1' : '0')
        formData.append('show_branch_name', form.show_branch_name ? '1' : '0')
        formData.append('whatsapp_token', form.whatsapp_token || '')
        formData.append('whatsapp_enabled', form.whatsapp_enabled ? '1' : '0')
        formData.append('whatsapp_template', form.whatsapp_template || '')

        if (logoFile) {
            formData.append('logo', logoFile)
        }

        try {
            // Use raw fetch for FormData since apiFetch might stick to JSON
            const token = localStorage.getItem('token')
            const res = await fetch(`${API_URL}/receipt-settings`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            })
            if (res.ok) {
                const data = await res.json()
                setForm(prev => ({ ...prev, ...data }))
                alert('Pengaturan berhasil disimpan')
            } else {
                alert('Gagal menyimpan pengaturan')
            }
        } catch (e) {
            console.error(e)
            alert('Terjadi kesalahan')
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="grid lg:grid-cols-2 gap-6 items-start">
            <div className="bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-semibold mb-4">Pengaturan Branding & Struk</h2>

                <div className="mb-4">
                    <label className="block text-sm font-medium mb-1">Pilih Cabang</label>
                    <select
                        className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                        value={branchId}
                        onChange={(e) => setBranchId(e.target.value)}
                    >
                        {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                </div>

                {loading ? (
                    <div>Memuat pengaturan...</div>
                ) : (
                    <form onSubmit={handleSave} className="space-y-4">
                        {userRole === 'Owner' && (
                            <div>
                                <label className="block text-sm font-medium mb-1">Nama Laundry</label>
                                <input
                                    className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                                    value={form.laundry_name}
                                    onChange={e => setForm({ ...form, laundry_name: e.target.value })}
                                />
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">Telepon</label>
                                <input
                                    className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                                    value={form.laundry_phone}
                                    onChange={e => setForm({ ...form, laundry_phone: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Lebar Kertas</label>
                                <select
                                    className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                                    value={form.width}
                                    onChange={e => setForm({ ...form, width: Number(e.target.value) })}
                                >
                                    <option value={58}>58mm</option>
                                    <option value={80}>80mm</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-1">Alamat</label>
                            <textarea
                                className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                                rows="2"
                                value={form.laundry_address}
                                onChange={e => setForm({ ...form, laundry_address: e.target.value })}
                            />
                        </div>

                        {/* Logo Upload restored */}
                        {userRole === 'Owner' && (
                            <div>
                                <label className="block text-sm font-medium mb-1">Logo</label>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={e => setLogoFile(e.target.files[0])}
                                    className="block w-full text-sm text-gray-500
                  file:mr-4 file:py-2 file:px-4
                  file:rounded-full file:border-0
                  file:text-sm file:font-semibold
                  file:bg-blue-50 file:text-blue-700
                  hover:file:bg-blue-100 dark:file:bg-gray-700 dark:file:text-gray-300"
                                />
                                {form.logo_path && !logoFile && (
                                    <div className="mt-2">
                                        <div className="text-xs text-gray-500 mb-1">Logo saat ini:</div>
                                        <img
                                            src={getImageUrl(form.logo_path)}
                                            alt="Current Logo"
                                            className="h-16 object-contain border rounded p-1"
                                        />
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="flex gap-4">
                            {/* Logo checkbox removed as per request */}
                            {/* {userRole === 'Owner' && (
                                <label className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={form.show_logo}
                                        onChange={e => setForm({ ...form, show_logo: e.target.checked })}
                                    />
                                    <span className="text-sm">Tampilkan Logo</span>
                                </label>
                            )} */}
                            <label className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={form.show_branch_name}
                                    onChange={e => setForm({ ...form, show_branch_name: e.target.checked })}
                                />
                                <span className="text-sm">Tampilkan Nama Cabang</span>
                            </label>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-1">Header Struk (Opsional)</label>
                            <input
                                className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                                placeholder="Contoh: Selamat Datang"
                                value={form.header}
                                onChange={e => setForm({ ...form, header: e.target.value })}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-1">Footer Struk</label>
                            <textarea
                                className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                                rows="3"
                                placeholder="Contoh: Barang yang tidak diambil > 30 hari..."
                                value={form.footer}
                                onChange={e => setForm({ ...form, footer: e.target.value })}
                            />
                        </div>

                        <div className="border-t pt-4 dark:border-gray-700">
                            <h3 className="font-semibold mb-3">WhatsApp Gateway (Fonnte)</h3>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Fonnte Token</label>
                                    <input
                                        className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                                        placeholder="Token dari Fonnte"
                                        value={form.whatsapp_token || ''}
                                        onChange={e => setForm({ ...form, whatsapp_token: e.target.value })}
                                    />
                                    <p className="text-xs text-gray-500 mt-1">
                                        Silakan daftar di <a href="https://fonnte.com/" target="_blank" rel="noreferrer" className="text-blue-500 hover:underline">https://fonnte.com/</a> lalu copy dan paste tokennya di sini.
                                    </p>
                                </div>
                                <div>
                                    <label className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            checked={form.whatsapp_enabled || false}
                                            onChange={e => setForm({ ...form, whatsapp_enabled: e.target.checked })}
                                        />
                                        <span className="text-sm">Aktifkan Kirim Pesan Saat "Siap"</span>
                                    </label>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Template Pesan</label>
                                    <textarea
                                        className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                                        rows="3"
                                        placeholder="Halo {name}..."
                                        value={form.whatsapp_template || ''}
                                        onChange={e => setForm({ ...form, whatsapp_template: e.target.value })}
                                    />
                                    <p className="text-xs text-gray-500 mt-1">Gunakan: {'{name}'} (Nama), {'{invoice}'} (Kode), {'{total}'} (Total Harga)</p>
                                </div>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={saving}
                            className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-50"
                        >
                            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
                        </button>
                    </form>
                )}
            </div>

            <div className="bg-gray-100 dark:bg-gray-900 rounded border border-gray-200 dark:border-gray-700 p-6 flex flex-col items-center justify-center min-h-[600px]">
                <h3 className="text-md font-semibold mb-4 text-gray-500">Live Preview</h3>
                <div className="bg-white p-4 shadow-lg transform transition-all duration-300 pointer-events-none origin-top scale-90">
                    {/* We render a static version of the receipt layout here by reusing logic or just mocking 
                 But since we have ReceiptPreview, let's try to wrap it or just rely on its inner content logic.
                 However, ReceiptPreview is a Modal. Let's create a specialized inline usage or just use the logic. 
              */}
                    <div
                        className="bg-white text-black p-4 text-xs font-mono"
                        style={{ width: form.width === 58 ? '220px' : '300px' }}
                    >
                        <div className="text-center mb-4">
                            {/* Logo removed from preview as per request */}
                            <div className="font-bold text-sm">{form.laundry_name}</div>
                            {form.show_branch_name && <div>{branches.find(b => String(b.id) === String(branchId))?.name || 'Nama Cabang'}</div>}
                            <div>{form.laundry_address}</div>
                            <div>{form.laundry_phone}</div>
                            {form.header && <div className="mt-2 text-[10px]">{form.header}</div>}
                        </div>

                        <div className="border-b border-black border-dashed my-2"></div>
                        <div className="mb-2">
                            <div>Invoice: INV-001</div>
                            <div>Tgl: {new Date().toLocaleDateString('id-ID')}</div>
                        </div>
                        <div className="border-b border-black border-dashed my-2"></div>

                        <div className="mb-2">
                            <div className="font-bold">Cuci Komplit</div>
                            <div className="flex justify-between">
                                <span>5 kg x 5.000</span>
                                <span>25.000</span>
                            </div>
                        </div>

                        <div className="border-b border-black border-dashed my-2"></div>
                        <div className="flex justify-between font-bold text-sm">
                            <span>TOTAL</span>
                            <span>Rp 25.000</span>
                        </div>
                        <div className="border-b border-black border-dashed my-2"></div>

                        <div className="text-center mt-4">
                            {form.footer && <div className="mb-2">{form.footer}</div>}

                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
