export class BluetoothPrinter {
    constructor() {
        this.device = null
        this.server = null
        this.characteristic = null
    }

    async connect() {
        if (this.device && this.device.gatt.connected) {
            return
        }

        try {
            this.device = await navigator.bluetooth.requestDevice({
                filters: [
                    { services: ['000018f0-0000-1000-8000-00805f9b34fb'] }, // Standard ESC/POS Service UUID
                ],
                optionalServices: ['000018f0-0000-1000-8000-00805f9b34fb'],
            })

            const onDisconnected = () => {
                console.log('Printer disconnected')
                this.device = null
            }
            this.device.addEventListener('gattserverdisconnected', onDisconnected)

            this.server = await this.device.gatt.connect()
            const service = await this.server.getPrimaryService('000018f0-0000-1000-8000-00805f9b34fb')
            this.characteristic = await service.getCharacteristic('00002af1-0000-1000-8000-00805f9b34fb') // Write characteristic

            localStorage.setItem('printerName', this.device.name)
        } catch (error) {
            console.error('Bluetooth error:', error)
            throw error
        }
    }

    async print(data) {
        if (!this.device || !this.device.gatt.connected) {
            await this.connect()
        }

        const CHUNK_SIZE = 100 // Avoid buffer overflow
        for (let i = 0; i < data.length; i += CHUNK_SIZE) {
            const chunk = data.slice(i, i + CHUNK_SIZE)
            await this.characteristic.writeValue(chunk)
        }
    }
}
