import { Link, useLocation } from 'react-router-dom'

const labels = {
  '': 'Dasbor',
  'pelanggan': 'Pelanggan',
  'layanan': 'Layanan',
  'harga': 'Harga',
  'transaksi': 'Transaksi',
  'branches': 'Cabang',
  'laporan': 'Laporan',
}

export default function Breadcrumbs() {
  const { pathname } = useLocation()
  const parts = pathname.replace(/^\/+/, '').split('/').filter(Boolean)
  const crumbs = [''].concat(parts)
  return (
    <nav className="text-sm">
      {crumbs.map((p, i) => {
        const url = '/' + crumbs.slice(1, i + 1).join('/')
        const isLast = i === crumbs.length - 1
        const label = labels[p] || p
        return (
          <span key={i}>
            {!isLast ? <Link className="text-blue-600" to={url || '/'}>{label}</Link> : <span>{label}</span>}
            {i < crumbs.length - 1 && <span className="mx-2 text-gray-400">/</span>}
          </span>
        )
      })}
    </nav>
  )
}
