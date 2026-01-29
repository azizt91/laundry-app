<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Laporan Transaksi</title>
    <style>
        body{font-family: DejaVu Sans, Arial, Helvetica, sans-serif; font-size:12px}
        table{width:100%; border-collapse:collapse}
        th,td{border:1px solid #ccc; padding:6px; text-align:left}
        th{background:#f0f0f0}
        h1{font-size:16px; margin-bottom:10px}
    </style>
    </head>
<body>
    <h1>Laporan Transaksi</h1>
    <table>
        <thead>
            <tr>
                <th>Kode</th>
                <th>Tanggal</th>
                <th>Pelanggan</th>
                <th>Cabang</th>
                <th>Layanan</th>
                <th>Satuan</th>
                <th>Jumlah</th>
                <th>Total</th>
                <th>Status</th>
            </tr>
        </thead>
        <tbody>
        @foreach($rows as $t)
            <tr>
                <td>{{ $t->code }}</td>
                <td>{{ $t->created_at->format('Y-m-d H:i') }}</td>
                <td>{{ $t->customer?->name }}</td>
                <td>{{ $t->branch?->name }}</td>
                <td>{{ $t->serviceType?->name }}</td>
                <td>{{ $t->serviceType?->pricing_unit }}</td>
                <td>{{ $t->serviceType?->pricing_unit === 'kg' ? $t->weight : $t->quantity }}</td>
                <td>{{ number_format($t->total_price, 0, ',', '.') }}</td>
                <td>{{ $t->status }}</td>
            </tr>
        @endforeach
        </tbody>
    </table>
</body>
</html>
