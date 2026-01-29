export const ESC = {
    Init: [0x1B, 0x40],
    Text: (text) => {
        const encoder = new TextEncoder('utf-8') // Basic UTF-8
        return [...encoder.encode(text)]
    },
    Feed: [0x0A],
    Cut: [0x1D, 0x56, 0x41, 0x00],
    Align: {
        Left: [0x1B, 0x61, 0x00],
        Center: [0x1B, 0x61, 0x01],
        Right: [0x1B, 0x61, 0x02],
    },
    Style: {
        BoldOn: [0x1B, 0x45, 0x01],
        BoldOff: [0x1B, 0x45, 0x00],
        Normal: [0x1D, 0x21, 0x00],
        Large: [0x1D, 0x21, 0x11], // 2x W, 2x H
    },
}

export const generateReceipt = (data, settings) => {
    const cmds = []

    // Init
    cmds.push(...ESC.Init)

    // Header
    cmds.push(...ESC.Align.Center)
    if (settings.show_logo) {
        // Logo printing is complex over BLE (bitmap), skipping for minimal implementation
        // Placeholder for logo space if needed
    }

    cmds.push(...ESC.Style.BoldOn)
    cmds.push(...ESC.Text((settings.laundry_name || 'Laundry App') + '\n'))
    cmds.push(...ESC.Style.BoldOff)

    if (settings.show_branch_name && data.branch?.name) {
        cmds.push(...ESC.Text(data.branch.name + '\n'))
    }

    if (settings.laundry_address) cmds.push(...ESC.Text(settings.laundry_address + '\n'))
    if (settings.laundry_phone) cmds.push(...ESC.Text(settings.laundry_phone + '\n'))
    if (settings.header) cmds.push(...ESC.Text(settings.header + '\n'))

    cmds.push(...ESC.Feed)

    // Body
    cmds.push(...ESC.Align.Left)
    cmds.push(...ESC.Text(`Invoice: ${data.code}\n`))
    cmds.push(...ESC.Text(`Tgl: ${new Date(data.created_at).toLocaleString('id-ID')}\n`))
    cmds.push(...ESC.Text(`Plg: ${data.customer?.name || '-'}\n`))
    cmds.push(...ESC.Text('-'.repeat(settings.width === 58 ? 32 : 48) + '\n'))

    // Items
    if (data.details && data.details.length > 0) {
        data.details.forEach(item => {
            const serviceName = item.service_type?.name || item.service_name || 'Layanan'
            const isKg = item.service_type?.pricing_unit === 'kg' || item.pricing_unit === 'kg'
            const unit = isKg ? `${item.weight || item.quantity} kg` : `${item.quantity} item`
            const price = Number(item.price_per_unit || 0).toLocaleString('id-ID')
            const subtotal = Number(item.subtotal || 0).toLocaleString('id-ID')

            cmds.push(...ESC.Align.Left)
            cmds.push(...ESC.Text(`${serviceName}\n`))
            
            // Layout: "Qty x Price      Subtotal"
            // Simple approach: Print Qty x Price, then newline, then align right for subtotal or try to fit in one line
            // For 58mm (32 chars), it's tight.
            // Line 1: Service Name
            // Line 2: 2 kg x 5.000 (Left)
            // Line 3:             10.000 (Right)
            
            cmds.push(...ESC.Text(`${unit} x ${price}\n`))
            cmds.push(...ESC.Align.Right)
            cmds.push(...ESC.Text(`${subtotal}\n`))
        })
    } else {
        // Fallback for legacy single item
        const serviceName = data.service_type?.name || 'Layanan'
        const unit = data.service_type?.pricing_unit === 'kg' ? `${data.weight} kg` : `${data.quantity} item`
        const price = Number(data.price_per_unit || 0).toLocaleString('id-ID')
        
        cmds.push(...ESC.Align.Left)
        cmds.push(...ESC.Text(`${serviceName}\n`))
        cmds.push(...ESC.Text(`${unit} x ${price}\n`))
        
        cmds.push(...ESC.Align.Right)
        cmds.push(...ESC.Text(`${Number(data.total_price).toLocaleString('id-ID')}\n`))
    }

    cmds.push(...ESC.Text('-'.repeat(settings.width === 58 ? 32 : 48) + '\n'))

    cmds.push(...ESC.Style.BoldOn)
    cmds.push(...ESC.Text(`TOTAL: Rp ${Number(data.total_price).toLocaleString('id-ID')}\n`))
    cmds.push(...ESC.Style.BoldOff)

    cmds.push(...ESC.Feed)

    // Footer
    cmds.push(...ESC.Align.Center)
    if (settings.footer) cmds.push(...ESC.Text(settings.footer + '\n'))


    cmds.push(...ESC.Feed)
    cmds.push(...ESC.Feed)

    // End
    // cmds.push(...ESC.Cut) // Cut often fails on cheap printers, can be optional

    return new Uint8Array(cmds)
}
