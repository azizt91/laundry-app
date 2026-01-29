import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch } from '../lib/api'
import ReceiptPreview from '../components/ReceiptPreview'

export default function POS() {
    const navigate = useNavigate()

    // Data State
    const [branches, setBranches] = useState([])
    const [customers, setCustomers] = useState([])
    const [services, setServices] = useState([])
    const [prices, setPrices] = useState([])
    const [receiptSettings, setReceiptSettings] = useState({})

    // UI State
    const [loading, setLoading] = useState(false)
    const [processing, setProcessing] = useState(false)
    const [activeTab, setActiveTab] = useState('service') // service | customer
    const [searchTerm, setSearchTerm] = useState('')
    const [showPayModal, setShowPayModal] = useState(false)
    const [previewTx, setPreviewTx] = useState(null)
    const [paymentAmount, setPaymentAmount] = useState('')
    const [showMobileCart, setShowMobileCart] = useState(false)

    // Transaction State
    const [branchId, setBranchId] = useState('')
    const [customerId, setCustomerId] = useState('')
    const [cart, setCart] = useState([])

    // Single Item Mode
    const [selectedServiceId, setSelectedServiceId] = useState('')
    const [weight, setWeight] = useState('')
    const [quantity, setQuantity] = useState('')
    const [notes, setNotes] = useState('')


    // Quick Add Customer State
    const [showAddCustomerModal, setShowAddCustomerModal] = useState(false)
    const [newCustomerName, setNewCustomerName] = useState('')
    const [newCustomerPhone, setNewCustomerPhone] = useState('')
    const [addingCustomer, setAddingCustomer] = useState(false)


    const [user, setUser] = useState(null)

    useEffect(() => {
        const init = async () => {
            setLoading(true)
            try {
                const [bRes, cRes, sRes, pRes, meRes] = await Promise.all([
                    apiFetch('/branches'),
                    apiFetch('/customers'),
                    apiFetch('/service-types'),
                    apiFetch('/service-prices'),
                    apiFetch('/me')
                ])

                const myBranchId = meRes?.branch_id || meRes?.user?.branch_id
                const myRole = meRes?.role || meRes?.user?.role || (Array.isArray(meRes?.roles) ? meRes.roles[0] : '')

                let availableBranches = bRes || []

                // If restricted user, only show their branch
                if (myBranchId && (myRole === 'Branch Admin' || myRole === 'Cashier')) {
                    availableBranches = availableBranches.filter(b => String(b.id) === String(myBranchId))
                }

                setBranches(availableBranches)
                setCustomers(cRes?.data || [])
                setServices(sRes || [])
                setPrices(pRes || [])

                if (availableBranches.length > 0) {
                    setBranchId(availableBranches[0].id)
                }
                setUser(meRes)

            } catch (e) {
                console.error(e)
            } finally {
                setLoading(false)
            }
        }
        init()
    }, [])

    // Load Receipt Settings when branch changes
    useEffect(() => {
        if (!branchId) return
        const loadSettings = async () => {
            try {
                const res = await apiFetch(`/receipt-settings/${branchId}`, { skipLoading: true })
                if (res) setReceiptSettings(res)
            } catch (e) { }
        }
        loadSettings()
    }, [branchId])

    const selectedService = useMemo(() => services.find(s => s.id === selectedServiceId), [services, selectedServiceId])

    const pricePerUnit = useMemo(() => {
        if (!selectedService || !branchId) return 0
        const p = prices.find(p => String(p.branch_id) === String(branchId) && String(p.service_type_id) === String(selectedService.id))
        return p ? Number(p.price_per_unit) : 0
    }, [prices, branchId, selectedService])

    // Current Input Subtotal
    const currentInputSubtotal = useMemo(() => {
        const val = selectedService?.pricing_unit === 'kg' ? Number(weight) : Number(quantity)
        return (val || 0) * pricePerUnit
    }, [selectedService, weight, quantity, pricePerUnit])

    // Cart Total
    const cartTotal = useMemo(() => {
        return cart.reduce((sum, item) => sum + item.subtotal, 0)
    }, [cart])

    const kembalian = useMemo(() => {
        const pay = Number(paymentAmount.replace(/\D/g, '')) || 0
        return pay - cartTotal
    }, [paymentAmount, cartTotal])

    const handleServiceSelect = (service) => {
        setSelectedServiceId(service.id)
        setWeight('')
        setQuantity('')
        // Focus input
        setTimeout(() => {
            document.getElementById('input-qty')?.focus()
        }, 100)
    }

    const addToCart = () => {
        if (!selectedService || (!weight && !quantity)) return

        const val = selectedService.pricing_unit === 'kg' ? Number(weight) : Number(quantity)
        if (val <= 0) {
            alert('Jumlah/Berat harus lebih dari 0')
            return
        }

        setCart(prev => {
            // Cek apakah layanan sudah ada di keranjang
            const existingItemIndex = prev.findIndex(item => item.service_type_id === selectedService.id)

            if (existingItemIndex >= 0) {
                // Update item yang sudah ada
                const newCart = [...prev]
                const existingItem = newCart[existingItemIndex]

                let newWeight = existingItem.weight
                let newQuantity = existingItem.quantity

                if (selectedService.pricing_unit === 'kg') {
                    newWeight = (Number(existingItem.weight) || 0) + Number(weight)
                } else {
                    newQuantity = (Number(existingItem.quantity) || 0) + Number(quantity)
                }

                // Hitung subtotal baru
                // Gunakan harga satuan yang sama (asumsi harga tidak berubah dalam satu sesi transaksi)
                const newVal = selectedService.pricing_unit === 'kg' ? newWeight : newQuantity
                const newSubtotal = newVal * existingItem.price_per_unit

                newCart[existingItemIndex] = {
                    ...existingItem,
                    weight: newWeight,
                    quantity: newQuantity,
                    subtotal: newSubtotal
                }

                return newCart
            } else {
                // Tambah item baru
                const newItem = {
                    id: Date.now(), // Temporary ID
                    service_type_id: selectedService.id,
                    service_name: selectedService.name,
                    pricing_unit: selectedService.pricing_unit,
                    price_per_unit: pricePerUnit,
                    weight: selectedService.pricing_unit === 'kg' ? Number(weight) : null,
                    quantity: selectedService.pricing_unit === 'item' ? Number(quantity) : null,
                    subtotal: currentInputSubtotal
                }
                return [...prev, newItem]
            }
        })
        
        // Reset Input
        setSelectedServiceId('')
        setWeight('')
        setQuantity('')
    }

    const removeFromCart = (index) => {
        setCart(prev => prev.filter((_, i) => i !== index))
    }

    const handleSave = async (print = false) => {
        if (!customerId || cart.length === 0) {
            alert('Mohon pilih pelanggan dan isi keranjang belanja')
            return
        }

        setProcessing(true)
        try {
            const payload = {
                customer_id: customerId,
                branch_id: branchId,
                notes: notes,
                items: cart.map(item => ({
                    service_type_id: item.service_type_id,
                    weight: item.weight,
                    quantity: item.quantity
                }))
            }

            const res = await apiFetch('/transactions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                skipLoading: true
            })

            if (res) {
                // Success
                if (print) {
                    const txForPreview = {
                        ...res,
                        customer: customers.find(c => c.id === customerId),
                        branch: branches.find(b => b.id === branchId),
                        details: res.details, // Backend returns details
                        created_at: new Date().toISOString()
                    }
                    setPreviewTx(txForPreview)
                    setPaymentAmount('')
                } else {
                    alert('Transaksi berhasil disimpan')
                    handleReset()
                }
                if (!print) handleReset()
            }
        } catch (e) {
            console.error('Transaction Error:', e)
            let msg = 'Gagal menyimpan transaksi'
            try {
                // Handle Laravel validation errors object
                if (typeof e === 'object' && e.errors) {
                     msg = Object.values(e.errors).flat().join('\n')
                } else if (e.message) {
                    msg = e.message
                }
            } catch {}
            alert(msg)
        } finally {
            setProcessing(false)
            setShowPayModal(false)
        }
    }

    const handleReset = () => {
        setSelectedServiceId('')
        setCustomerId('')
        setWeight('')
        setQuantity('')
        setNotes('')
        setPaymentAmount('')
        setSearchTerm('')
        setCart([])
    }

    const handleQuickAddCustomer = async (e) => {
        e.preventDefault()
        if (!newCustomerName) return

        setAddingCustomer(true)
        try {
            const payload = {
                name: newCustomerName,
                phone: newCustomerPhone,
                branch_id: branchId // Will be ignored/overwritten by backend if Cashier/Branch Admin
            }

            const res = await apiFetch('/customers', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })

            if (res) {
                // Add to list and select
                setCustomers(prev => [res, ...prev])
                setCustomerId(res.id)
                setSearchTerm('')
                setShowAddCustomerModal(false)
                setNewCustomerName('')
                setNewCustomerPhone('')
                alert('Pelanggan berhasil ditambahkan!')
            }
        } catch (error) {
            console.error(error)
            alert('Gagal menambah pelanggan')
        } finally {
            setAddingCustomer(false)
        }
    }

    // Reset service when branch changes
    useEffect(() => {
        setSelectedServiceId('')
    }, [branchId])

    const filteredCustomers = customers.filter(c =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.phone.includes(searchTerm)
    )

    const MONEY_BUTTONS = [50000, 100000, 150000, 200000, 500000, 1000000]

    return (
        <div className="flex flex-col md:flex-row h-screen bg-gray-100 dark:bg-gray-900 overflow-hidden">
            {/* Left: Content */}
            <div className="flex-1 flex flex-col h-full overflow-hidden">
                {/* Header */}
                <div className="bg-white dark:bg-gray-800 p-4 border-b dark:border-gray-700 flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => navigate('/')}
                            className="p-2 -ml-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500"
                            title="Kembali ke Dashboard"
                        >
                            ⬅
                        </button>
                        <h1 className="font-bold text-xl">POS System</h1>
                    </div>
                    <select
                        className="border rounded px-3 py-1 dark:bg-gray-900 dark:border-gray-700"
                        value={branchId}
                        onChange={e => setBranchId(e.target.value)}
                    >
                        {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                </div>

                <div className="flex-1 flex overflow-hidden">
                    {/* Customer & Service Selection */}
                    <div className="flex-1 p-4 overflow-y-auto">

                        {/* Customer Search */}
                        <div className="mb-6">
                            <label className="block text-sm font-medium mb-1 text-gray-500">Pelanggan</label>
                            <div className="flex gap-2">
                                <div className="relative flex-1">
                                    <input
                                        className="w-full border rounded-lg px-4 py-3 dark:bg-gray-800 dark:border-gray-600 focus:ring-2 focus:ring-blue-500"
                                        placeholder="Cari Pelanggan (Nama / HP)..."
                                        value={customerId ? (customers.find(c => c.id === customerId)?.name || '') : searchTerm}
                                        onChange={e => { setSearchTerm(e.target.value); setCustomerId('') }}
                                    />
                                    {customerId && (
                                        <button
                                            onClick={() => { setCustomerId(''); setSearchTerm('') }}
                                            className="absolute right-3 top-3 text-gray-400 hover:text-red-500"
                                        >✕</button>
                                    )}

                                    {/* Dropdown */}
                                    {searchTerm && !customerId && (
                                        <div className="absolute top-full left-0 right-0 bg-white dark:bg-gray-800 shadow-xl border dark:border-gray-700 rounded-lg mt-1 max-h-60 overflow-y-auto z-10">
                                            {filteredCustomers.map(c => (
                                                <div
                                                    key={c.id}
                                                    className="p-3 hover:bg-blue-50 dark:hover:bg-gray-700 cursor-pointer border-b dark:border-gray-700 last:border-0"
                                                    onClick={() => { setCustomerId(c.id); setSearchTerm('') }}
                                                >
                                                    <div className="font-bold">{c.name}</div>
                                                    <div className="text-xs text-gray-500">{c.phone}</div>
                                                </div>
                                            ))}
                                            {filteredCustomers.length === 0 && (
                                                <div className="p-3 text-gray-500 text-center">Tidak ditemukan.</div>
                                            )}
                                        </div>
                                    )}
                                </div>
                                <button
                                    onClick={() => setShowAddCustomerModal(true)}
                                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 rounded-lg font-bold text-xl"
                                    title="Tambah Pelanggan Baru"
                                >
                                    +
                                </button>
                            </div>
                        </div>

                        {/* Services Grid */}
                        <div>
                            <label className="block text-sm font-medium mb-2 text-gray-500">Pilih Layanan</label>
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                                {services.map(s => {
                                    const p = prices.find(x => String(x.branch_id) === String(branchId) && String(x.service_type_id) === String(s.id))
                                    const price = p ? Number(p.price_per_unit) : 0
                                    const active = selectedServiceId === s.id
                                    const available = price > 0

                                    return (
                                        <div
                                            key={s.id}
                                            onClick={() => available && handleServiceSelect(s)}
                                            className={`
                                            rounded-xl p-4 border transition-all relative overflow-hidden
                                            ${!available ? 'opacity-50 cursor-not-allowed bg-gray-100 dark:bg-gray-800' : 'cursor-pointer'}
                                            ${active ? 'bg-blue-600 text-white border-blue-600 shadow-lg scale-105' : available ? 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-blue-400' : ''}
                                        `}
                                        >
                                            {!available && (
                                                <div className="absolute inset-0 flex items-center justify-center bg-gray-200/50 dark:bg-black/50 backdrop-blur-[1px] z-10">
                                                    <span className="text-xs font-bold text-red-600 bg-white px-2 py-1 rounded shadow">Belum diatur</span>
                                                </div>
                                            )}
                                            <div className="font-bold text-lg mb-1">{s.name}</div>
                                            <div className={`text-sm ${active ? 'text-blue-100' : 'text-gray-500'}`}>
                                                {available ? `Rp ${price.toLocaleString('id-ID')} / ${s.pricing_unit}` : 'Harga belum tersedia'}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Mobile Bottom Bar */}
                <div className="md:hidden bg-white dark:bg-gray-800 p-4 border-t dark:border-gray-700 flex items-center justify-between shrink-0">
                    <div>
                        <div className="text-xs text-gray-500">Total Estimasi</div>
                        <div className="font-bold text-blue-600">{Number(cartTotal).toLocaleString('id-ID')}</div>
                    </div>
                    <button
                        onClick={() => setShowMobileCart(true)}
                        className="bg-blue-600 text-white px-6 py-2 rounded-lg font-bold shadow-lg"
                    >
                        Lihat Pesanan
                    </button>
                </div>
            </div>

            {/* Right: Order Summary (Sidebar) */}
            <div className={`
                fixed inset-0 z-30 bg-white dark:bg-gray-800 md:static md:w-96 md:flex flex-col border-l dark:border-gray-700 shadow-2xl transition-transform duration-300
                ${showMobileCart ? 'translate-y-0' : 'translate-y-full md:translate-y-0'}
            `}>
                {/* Mobile Header */}
                <div className="md:hidden p-4 border-b dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-900">
                    <h2 className="font-bold">Keranjang</h2>
                    <button onClick={() => setShowMobileCart(false)} className="p-2 bg-gray-200 dark:bg-gray-700 rounded-full">✕</button>
                </div>
                <div className="p-6 flex-1 flex flex-col overflow-hidden">
                    <h2 className="text-xl font-bold mb-4">Input Pesanan</h2>

                    {/* Input Section */}
                    <div className="mb-6 bg-gray-50 dark:bg-gray-900 p-4 rounded-xl border dark:border-gray-700">
                        {selectedService ? (
                            <>
                                <div className="mb-4">
                                    <span className="text-xs font-bold uppercase text-gray-400 tracking-wider">Layanan</span>
                                    <div className="text-lg font-bold text-blue-600 mt-1">{selectedService.name}</div>
                                </div>

                                <div className="mb-4">
                                    <label className="text-xs font-bold uppercase text-gray-400 tracking-wider mb-2 block">
                                        Input {selectedService.pricing_unit === 'kg' ? 'Berat (KG)' : 'Jumlah (Item)'}
                                    </label>
                                    <div className="flex gap-2">
                                        <input
                                            id="input-qty"
                                            type="number"
                                            className="w-full text-2xl font-bold border-b-2 border-gray-300 focus:border-blue-600 outline-none py-1 bg-transparent"
                                            placeholder="0"
                                            autoFocus
                                            value={selectedService.pricing_unit === 'kg' ? weight : quantity}
                                            onChange={e => selectedService.pricing_unit === 'kg' ? setWeight(e.target.value) : setQuantity(e.target.value)}
                                            onKeyDown={e => {
                                                if (e.key === 'Enter') addToCart()
                                            }}
                                        />
                                        <button 
                                            onClick={addToCart}
                                            className="bg-blue-600 text-white px-4 rounded-lg font-bold hover:bg-blue-700"
                                        >
                                            Tambah
                                        </button>
                                    </div>
                                </div>
                                
                                <div className="flex justify-between items-center text-sm text-gray-500">
                                    <span>Subtotal Input:</span>
                                    <span className="font-bold text-gray-700 dark:text-gray-300">Rp {currentInputSubtotal.toLocaleString('id-ID')}</span>
                                </div>
                            </>
                        ) : (
                            <div className="text-center text-gray-400 py-4">
                                Pilih layanan di sebelah kiri untuk input
                            </div>
                        )}
                    </div>

                    {/* Cart List */}
                    <div className="flex-1 overflow-y-auto mb-4 pr-1">
                        <h3 className="font-bold text-sm text-gray-500 mb-2">Daftar Belanja ({cart.length})</h3>
                        {cart.length === 0 ? (
                            <div className="text-center text-gray-400 py-8 border-2 border-dashed rounded-xl">
                                Keranjang Kosong
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {cart.map((item, idx) => (
                                    <div key={item.id} className="bg-white dark:bg-gray-700 p-3 rounded-lg border dark:border-gray-600 shadow-sm flex justify-between items-center group">
                                        <div>
                                            <div className="font-bold text-sm">{item.service_name}</div>
                                            <div className="text-xs text-gray-500">
                                                {item.weight || item.quantity} {item.pricing_unit} x Rp {Number(item.price_per_unit).toLocaleString('id-ID')}
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="font-bold text-sm">Rp {item.subtotal.toLocaleString('id-ID')}</div>
                                            <button 
                                                onClick={() => removeFromCart(idx)}
                                                className="text-red-500 text-xs hover:underline opacity-0 group-hover:opacity-100 transition-opacity"
                                            >
                                                Hapus
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Notes */}
                    <div className="mb-4">
                        <label className="text-xs text-gray-400">Catatan Transaksi</label>
                        <textarea
                            className="w-full mt-1 border rounded p-2 text-sm dark:bg-gray-900 dark:border-gray-600"
                            rows="2"
                            value={notes}
                            onChange={e => setNotes(e.target.value)}
                        />
                    </div>

                    {/* Bottom Total Area */}
                    <div className="mt-auto pt-4 border-t dark:border-gray-700">
                        <div className="flex justify-between items-end mb-4">
                            <span className="text-gray-500 font-medium">Total Bayar</span>
                            <span className="text-3xl font-bold text-blue-600">Rp {cartTotal.toLocaleString('id-ID')}</span>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <button
                                onClick={handleReset}
                                className="py-3 px-4 rounded-xl border border-gray-300 font-bold text-gray-600 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                            >
                                Reset
                            </button>
                            <button
                                disabled={cart.length === 0}
                                onClick={() => setShowPayModal(true)}
                                className="py-3 px-4 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 disabled:opacity-50 shadow-lg shadow-blue-200"
                            >
                                Bayar
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Payment Modal */}
            {showPayModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
                        <div className="p-6 bg-blue-600 text-white text-center">
                            <div className="text-sm opacity-90 mb-1">Total Tagihan</div>
                            <div className="text-4xl font-bold">Rp {cartTotal.toLocaleString('id-ID')}</div>
                        </div>

                        <div className="p-6">
                            <div className="mb-4">
                                <label className="block text-sm font-medium mb-2 text-gray-500">Uang Diterima (Tunai)</label>
                                <input
                                    className="w-full text-2xl font-bold border rounded-lg px-4 py-3 dark:bg-gray-900 dark:border-gray-600 mb-2"
                                    placeholder="0"
                                    value={paymentAmount}
                                    onChange={e => setPaymentAmount(e.target.value)}
                                />
                                {/* Money Buttons */}
                                <div className="grid grid-cols-3 gap-2">
                                    {MONEY_BUTTONS.map(amt => (
                                        <button
                                            key={amt}
                                            onClick={() => setPaymentAmount(String(amt))}
                                            className="py-2 rounded border hover:bg-blue-50 dark:hover:bg-gray-700 text-sm font-bold bg-gray-50 dark:bg-gray-700 dark:border-gray-600"
                                        >
                                            {amt === 50000 ? '50rb' : amt === 100000 ? '100rb' : amt === 150000 ? '150rb' : amt === 200000 ? '200rb' : amt === 500000 ? '500rb' : '1jt'}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {Number(paymentAmount) > 0 && (
                                <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg flex justify-between items-center">
                                    <span className="font-bold text-gray-600 dark:text-gray-400">Kembalian</span>
                                    <span className={`text-xl font-bold ${kembalian < 0 ? 'text-red-500' : 'text-green-600'}`}>
                                        Rp {kembalian.toLocaleString('id-ID')}
                                    </span>
                                </div>
                            )}

                            <div className="space-y-3">
                                <button
                                    onClick={() => handleSave(true)}
                                    disabled={processing}
                                    className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50 flex justify-center items-center gap-2"
                                >
                                    {processing ? 'Memproses...' : '✅ Bayar & Cetak Struk'}
                                </button>
                                <button
                                    onClick={() => handleSave(false)}
                                    disabled={processing}
                                    className="w-full py-3 border border-blue-600 text-blue-600 rounded-xl font-bold hover:bg-blue-50 dark:hover:bg-gray-900"
                                >
                                    Simpan Tanpa Cetak
                                </button>
                                <button
                                    onClick={() => setShowPayModal(false)}
                                    className="w-full py-3 text-gray-500 font-medium hover:text-gray-700"
                                >
                                    Batal
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Quick Add Customer Modal */}
            {showAddCustomerModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden animate-fade-in-up">
                        <div className="p-4 bg-blue-600 text-white flex justify-between items-center">
                            <h3 className="font-bold text-lg">Tambah Pelanggan Baru</h3>
                            <button onClick={() => setShowAddCustomerModal(false)} className="text-white hover:bg-blue-700 p-1 rounded-full">✕</button>
                        </div>
                        <form onSubmit={handleQuickAddCustomer} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-bold mb-2 dark:text-gray-300">Nama Lengkap</label>
                                <input
                                    autoFocus
                                    required
                                    className="w-full border rounded-lg px-4 py-3 dark:bg-gray-900 dark:border-gray-600 focus:ring-2 focus:ring-blue-500"
                                    placeholder="Contoh: Budi Santoso"
                                    value={newCustomerName}
                                    onChange={e => setNewCustomerName(e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold mb-2 dark:text-gray-300">No. WhatsApp / HP</label>
                                <input
                                    type="tel"
                                    className="w-full border rounded-lg px-4 py-3 dark:bg-gray-900 dark:border-gray-600 focus:ring-2 focus:ring-blue-500"
                                    placeholder="Contoh: 081234567890"
                                    value={newCustomerPhone}
                                    onChange={e => setNewCustomerPhone(e.target.value)}
                                />
                            </div>
                            <div className="pt-2">
                                <button
                                    type="submit"
                                    disabled={addingCustomer || !newCustomerName}
                                    className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50 flex justify-center items-center gap-2 shadow-lg shadow-blue-200"
                                >
                                    {addingCustomer ? 'Menyimpan...' : 'Simpan & Pilih'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Receipt Preview Modal */}
            {previewTx && (
                <ReceiptPreview
                    transaction={previewTx}
                    settings={receiptSettings}
                    onClose={() => { setPreviewTx(null); handleReset(); }}
                />
            )}
        </div>
    )
}
