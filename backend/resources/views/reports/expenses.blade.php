<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Laporan Pengeluaran</title>
    <style>
        body{font-family: DejaVu Sans, Arial, Helvetica, sans-serif; font-size:12px}
        table{width:100%; border-collapse:collapse}
        th,td{border:1px solid #ccc; padding:6px; text-align:left}
        th{background:#f0f0f0}
        h1{font-size:16px; margin-bottom:10px}
        .text-right{text-align:right}
    </style>
    </head>
<body>
    <h1>Laporan Pengeluaran</h1>
    <table>
        <thead>
            <tr>
                <th>Tanggal</th>
                <th>Kategori</th>
                <th>Deskripsi</th>
                <th>Cabang</th>
                <th>Dibuat Oleh</th>
                <th>Jumlah (Rp)</th>
            </tr>
        </thead>
        <tbody>
        @foreach($rows as $e)
            <tr>
                <td>{{ $e->expense_date->format('Y-m-d') }}</td>
                <td>{{ $e->category }}</td>
                <td>{{ $e->description }}</td>
                <td>{{ $e->branch?->name }}</td>
                <td>{{ $e->creator?->name }}</td>
                <td class="text-right">{{ number_format($e->amount, 0, ',', '.') }}</td>
            </tr>
        @endforeach
        </tbody>
        <tfoot>
            <tr>
                <th colspan="5" class="text-right">Total</th>
                <th class="text-right">{{ number_format($rows->sum('amount'), 0, ',', '.') }}</th>
            </tr>
        </tfoot>
    </table>
</body>
</html>
