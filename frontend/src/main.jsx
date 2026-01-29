import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Protected from './routes/Protected.jsx'
import Branches from './pages/Branches.jsx'
import Harga from './pages/Harga.jsx'
import Laporan from './pages/Laporan.jsx'
import Layanan from './pages/Layanan.jsx'
import Pelanggan from './pages/Pelanggan.jsx'
import Transaksi from './pages/Transaksi.jsx'
import Settings from './pages/Settings.jsx'
import POS from './pages/POS.jsx'
import Pengguna from './pages/Pengguna.jsx'
import Profil from './pages/Profil.jsx'
import Expenses from './pages/Expenses.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/" element={<Protected><App /></Protected>}>
          <Route index element={<Dashboard />} />
          <Route path="pos" element={<POS />} />
          <Route path="branches" element={<Branches />} />
          <Route path="harga" element={<Harga />} />
          <Route path="laporan" element={<Laporan />} />
          <Route path="layanan" element={<Layanan />} />
          <Route path="pelanggan" element={<Pelanggan />} />
          <Route path="transaksi" element={<Transaksi />} />
          <Route path="expenses" element={<Expenses />} />
          <Route path="settings" element={<Settings />} />
          <Route path="pengguna" element={<Pengguna />} />
          <Route path="profil" element={<Profil />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
