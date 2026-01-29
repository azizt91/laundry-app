import { useRef, useState, useEffect } from 'react'
import { BluetoothPrinter } from '../lib/bluetooth'
import { generateReceipt } from '../lib/escpos'
import { apiFetch, getImageUrl } from '../lib/api'

export default function ReceiptPreview({ transaction, settings, onClose, role }) {
    const [printing, setPrinting] = useState(false)
    const [printerName, setPrinterName] = useState(localStorage.getItem('printerName') || '')

    // Clean settings derived from props or defaults
    const config = {
        width: settings?.width || 58,
        laundry_name: settings?.laundry_name || 'Laundry App',
        laundry_address: settings?.laundry_address || '',
        laundry_phone: settings?.laundry_phone || '',
        header: settings?.header || '',
        footer: settings?.footer || '',
        show_logo: settings?.show_logo || false,
        show_branch_name: settings?.show_branch_name !== false,
        // Logo removed as per request
        // logo_path: settings?.logo_path || null,
    }

    // Calculate paper width in pixels for preview (approx 1mm = 3.8px)
    const pixelWidth = config.width === 58 ? '220px' : '300px'

    const handlePrintBT = async () => {
        setPrinting(true)
        try {
            const printer = new BluetoothPrinter()
            const data = generateReceipt(transaction, config)
            await printer.print(data)
            setPrinterName(localStorage.getItem('printerName'))
            alert('Berhasil mencetak!')
        } catch (e) {
            console.error(e)
            alert('Gagal mencetak: ' + e.message)
        } finally {
            setPrinting(false)
        }
    }

    const handlePrintBrowser = () => {
        window.print()
    }

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 print:p-0 print:bg-white print:static">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md mx-auto flex flex-col max-h-[90vh] print:shadow-none print:w-auto print:max-w-none">

                {/* Header (No Print) */}
                <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center print:hidden">
                    <h3 className="font-bold text-lg">Pratinjau Struk</h3>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                        ✕
                    </button>
                </div>

                {/* Preview Area */}
                <div className="flex-1 overflow-y-auto p-8 bg-gray-100 dark:bg-gray-900 flex justify-center print:p-0 print:bg-white">
                    <div
                        className="bg-white text-black p-4 text-xs font-mono shadow-sm print:shadow-none"
                        style={{ width: pixelWidth, minHeight: '300px' }}
                    >
                        <div className="text-center mb-4">
                            {/* Logo removed as per request */}
                            <div className="font-bold text-sm">{config.laundry_name}</div>
                            {config.show_branch_name && transaction.branch && <div>{transaction.branch.name}</div>}
                            <div>{config.laundry_address}</div>
                            <div>{config.laundry_phone}</div>
                            {config.header && <div className="mt-2 text-[10px]">{config.header}</div>}
                        </div>

                        <div className="border-b border-black border-dashed my-2"></div>

                        <div className="mb-2">
                            <div>Invoice: {transaction.code}</div>
                            <div>Tgl: {new Date(transaction.created_at).toLocaleString('id-ID')}</div>
                            <div>Plg: {transaction.customer?.name}</div>
                        </div>

                        <div className="border-b border-black border-dashed my-2"></div>

                        <div className="mb-2">
                            {transaction.details && transaction.details.length > 0 ? (
                                transaction.details.map((item, idx) => (
                                    <div key={idx} className="mb-2">
                                        <div className="font-bold">{item.service_type?.name || item.service_name}</div>
                                        <div className="flex justify-between">
                                            <span>{item.service_type?.pricing_unit === 'kg' ?
                                                `${item.quantity || item.weight} kg` :
                                                `${item.quantity} item`
                                            } x {Number(item.price_per_unit).toLocaleString('id-ID')}</span>
                                            <span>{Number(item.subtotal).toLocaleString('id-ID')}</span>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="mb-2">
                                    <div className="font-bold">{transaction.service_type?.name}</div>
                                    <div className="flex justify-between">
                                        <span>{config.width === 58 ?
                                            `${transaction.weight || transaction.quantity} x ${Number(transaction.price_per_unit).toLocaleString()}` :
                                            `${transaction.weight ? transaction.weight + 'kg' : transaction.quantity + 'item'} x ${Number(transaction.price_per_unit).toLocaleString('id-ID')}`
                                        }</span>
                                        <span>{Number(transaction.total_price).toLocaleString('id-ID')}</span>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="border-b border-black border-dashed my-2"></div>

                        <div className="flex justify-between font-bold text-sm">
                            <span>TOTAL</span>
                            <span>Rp {Number(transaction.total_price).toLocaleString('id-ID')}</span>
                        </div>

                        <div className="border-b border-black border-dashed my-2"></div>

                        <div className="text-center mt-4">
                            {config.footer && <div className="mb-2">{config.footer}</div>}

                        </div>
                    </div>
                </div>

                {/* Actions (No Print) */}
                <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex flex-col gap-2 print:hidden">
                    <button
                        onClick={handlePrintBT}
                        disabled={printing}
                        className="w-full py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {printing ? 'Mencetak...' : 'Cetak via Bluetooth'}
                        {printerName && <span className="text-xs opacity-75">({printerName})</span>}
                    </button>

                    <button
                        onClick={handlePrintBrowser}
                        className="w-full py-2 border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-50 dark:hover:bg-gray-700"
                    >
                        Cetak via Browser (PDF)
                    </button>
                </div>
            </div>
        </div>
    )
}
