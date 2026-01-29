import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useState, useRef } from 'react'
import {
  LayoutDashboard,
  ShoppingCart,
  History,
  Users,
  Package,
  Tags,
  FileText,
  Building2,
  Settings,
  UserCircle,
  LogOut,
  Moon,
  Sun,
  User,
  ChevronDown,
  Wallet
} from 'lucide-react'
import './index.css'
import Breadcrumbs from './components/Breadcrumbs.jsx'
import LoadingOverlay from './components/LoadingOverlay.jsx'
import Toast from './components/Toast.jsx'
import OfflineBanner from './components/OfflineBanner.jsx'
import { apiFetch, getImageUrl } from './lib/api.js'

function App() {
  const navigate = useNavigate()
  const [token, setToken] = useState(localStorage.getItem('token') || '')
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light')
  const { pathname } = useLocation()
  const [role, setRole] = useState('')
  const [userName, setUserName] = useState('')
  const [userEmail, setUserEmail] = useState('')
  const [permissions, setPermissions] = useState([])
  const [brand, setBrand] = useState({ name: 'Laundry Admin', logo: null })
  const [profileOpen, setProfileOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const profileRef = useRef(null)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('theme', theme)
  }, [theme])

  useEffect(() => {
    const handler = () => setToken(localStorage.getItem('token') || '')
    window.addEventListener('storage', handler)
    return () => window.removeEventListener('storage', handler)
  }, [])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    const loadProfile = async () => {
      if (!token) return
      try {
        const me = await apiFetch('/me')
        const roles =
          me?.roles ||
          me?.user?.roles ||
          me?.data?.roles ||
          (Array.isArray(me?.user?.role) ? me.user.role : me?.role ? [me.role] : [])
        const primary = Array.isArray(roles) ? (roles[0] || '') : roles || ''
        setRole(primary)
        setUserName(me?.user?.name || me?.name || 'Admin')
        setUserEmail(me?.user?.email || me?.email || '')
        setPermissions(me?.menu_permissions || me?.user?.menu_permissions || [])
      } catch {
        setRole('')
        setUserName('')
        setPermissions([])
      }
    }
    loadProfile()
  }, [token])

  useEffect(() => {
    const loadBranding = async () => {
      try {
        const res = await apiFetch('/branding')
        if (res) {
          setBrand({
            name: res.laundry_name || 'LaundryKu',
            logo: getImageUrl(res.logo_path)
          })
          document.title = res.laundry_name || 'Laundry Admin'
          if (res.logo_path) {
            const link = document.querySelector("link[rel~='icon']")
            if (link) {
              link.href = getImageUrl(res.logo_path)
            } else {
              const newLink = document.createElement('link')
              newLink.rel = 'icon'
              newLink.href = getImageUrl(res.logo_path)
              document.head.appendChild(newLink)
            }
          }
        }
      } catch (e) {
        // ignore
      }
    }
    loadBranding()
  }, [])

  const logout = async () => {
    if (!token) return
    try {
      await apiFetch('/logout', { method: 'POST' })
    } catch (e) {
      // ignore
    }
    localStorage.removeItem('token')
    setToken('')
    window.location.href = '/login'
  }

  const navClass = (path) => {
    const isActive = pathname === path
    return `flex items-center gap-3 px-3 py-2 rounded transition-colors ${isActive
      ? 'bg-blue-600 text-white hover:bg-blue-700'
      : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200'
      }`
  }

  const hidden = new Set()
  if (role !== 'Owner') {
    hidden.add('/branches')
  }
  if (role === 'Cashier') {
    hidden.add('/pengguna')
    hidden.add('/expenses')
    hidden.add('/settings')
    const CORE_MENUS = ['/', '/pos', '/pelanggan', '/transaksi']
    // if (!permissions.includes('/transaksi')) hidden.add('/transaksi')
    if (!permissions.includes('/layanan')) hidden.add('/layanan')
    if (!permissions.includes('/harga')) hidden.add('/harga')
    if (!permissions.includes('/laporan')) hidden.add('/laporan')
  }

  const isPOS = pathname === '/pos'

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 dark:text-gray-100">
      <OfflineBanner />
      <div className="flex">
        {!isPOS && (
          <>
            {/* Desktop Sidebar */}
            <aside className="hidden md:block w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 min-h-screen flex-shrink-0">
              <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center gap-3">
                {brand.logo && <img src={brand.logo} alt="Logo" className="w-8 h-8 object-contain" />}
                <span className="text-xl font-semibold text-blue-600 truncate">{brand.name}</span>
              </div>
              <nav className="p-4 space-y-1">
                {!hidden.has('/') && (
                  <Link className={navClass('/')} to="/">
                    <LayoutDashboard size={20} />
                    <span>Dasbor</span>
                  </Link>
                )}
                <Link className={navClass('/pos')} to="/pos">
                  <ShoppingCart size={20} />
                  <span>POS (Kasir)</span>
                </Link>
                {!hidden.has('/transaksi') && (
                  <Link className={navClass('/transaksi')} to="/transaksi">
                    <History size={20} />
                    <span>Histori Transaksi</span>
                  </Link>
                )}
                {!hidden.has('/expenses') && (
                  <Link className={navClass('/expenses')} to="/expenses">
                    <Wallet size={20} />
                    <span>Pengeluaran</span>
                  </Link>
                )}
                {!hidden.has('/pelanggan') && (
                  <Link className={navClass('/pelanggan')} to="/pelanggan">
                    <Users size={20} />
                    <span>Pelanggan</span>
                  </Link>
                )}
                {!hidden.has('/layanan') && (
                  <Link className={navClass('/layanan')} to="/layanan">
                    <Package size={20} />
                    <span>Layanan</span>
                  </Link>
                )}
                {!hidden.has('/harga') && (
                  <Link className={navClass('/harga')} to="/harga">
                    <Tags size={20} />
                    <span>Harga</span>
                  </Link>
                )}
                {!hidden.has('/laporan') && (
                  <Link className={navClass('/laporan')} to="/laporan">
                    <FileText size={20} />
                    <span>Laporan</span>
                  </Link>
                )}
                {!hidden.has('/branches') && (
                  <Link className={navClass('/branches')} to="/branches">
                    <Building2 size={20} />
                    <span>Cabang</span>
                  </Link>
                )}
                {!hidden.has('/pengguna') && (
                  <Link className={navClass('/pengguna')} to="/pengguna">
                    <UserCircle size={20} />
                    <span>Pengguna</span>
                  </Link>
                )}
                {!hidden.has('/settings') && (
                  <Link className={navClass('/settings')} to="/settings">
                    <Settings size={20} />
                    <span>Pengaturan</span>
                  </Link>
                )}
              </nav>
            </aside>

            {/* Mobile Sidebar Overlay */}
            {mobileMenuOpen && (
              <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={() => setMobileMenuOpen(false)}></div>
            )}

            {/* Mobile Sidebar Drawer */}
            <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-gray-800 border-r dark:border-gray-700 transform transition-transform duration-200 ease-in-out md:hidden ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
              <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {brand.logo && <img src={brand.logo} alt="Logo" className="w-8 h-8 object-contain" />}
                  <span className="text-xl font-semibold text-blue-600 truncate">{brand.name}</span>
                </div>
                <button onClick={() => setMobileMenuOpen(false)} className="text-gray-500">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
              <nav className="p-4 space-y-1">
                {!hidden.has('/') && (
                  <Link className={navClass('/')} to="/" onClick={() => setMobileMenuOpen(false)}>
                    <LayoutDashboard size={20} />
                    <span>Dasbor</span>
                  </Link>
                )}
                <Link className={navClass('/pos')} to="/pos" onClick={() => setMobileMenuOpen(false)}>
                  <ShoppingCart size={20} />
                  <span>POS (Kasir)</span>
                </Link>
                {!hidden.has('/transaksi') && (
                  <Link className={navClass('/transaksi')} to="/transaksi" onClick={() => setMobileMenuOpen(false)}>
                    <History size={20} />
                    <span>Histori Transaksi</span>
                  </Link>
                )}
                {!hidden.has('/expenses') && (
                  <Link className={navClass('/expenses')} to="/expenses" onClick={() => setMobileMenuOpen(false)}>
                    <Wallet size={20} />
                    <span>Pengeluaran</span>
                  </Link>
                )}
                {!hidden.has('/pelanggan') && (
                  <Link className={navClass('/pelanggan')} to="/pelanggan" onClick={() => setMobileMenuOpen(false)}>
                    <Users size={20} />
                    <span>Pelanggan</span>
                  </Link>
                )}
                {!hidden.has('/layanan') && (
                  <Link className={navClass('/layanan')} to="/layanan" onClick={() => setMobileMenuOpen(false)}>
                    <Package size={20} />
                    <span>Layanan</span>
                  </Link>
                )}
                {!hidden.has('/harga') && (
                  <Link className={navClass('/harga')} to="/harga" onClick={() => setMobileMenuOpen(false)}>
                    <Tags size={20} />
                    <span>Harga</span>
                  </Link>
                )}
                {!hidden.has('/laporan') && (
                  <Link className={navClass('/laporan')} to="/laporan" onClick={() => setMobileMenuOpen(false)}>
                    <FileText size={20} />
                    <span>Laporan</span>
                  </Link>
                )}
                {!hidden.has('/branches') && (
                  <Link className={navClass('/branches')} to="/branches" onClick={() => setMobileMenuOpen(false)}>
                    <Building2 size={20} />
                    <span>Cabang</span>
                  </Link>
                )}
                {!hidden.has('/pengguna') && (
                  <Link className={navClass('/pengguna')} to="/pengguna" onClick={() => setMobileMenuOpen(false)}>
                    <UserCircle size={20} />
                    <span>Pengguna</span>
                  </Link>
                )}
                {!hidden.has('/settings') && (
                  <Link className={navClass('/settings')} to="/settings" onClick={() => setMobileMenuOpen(false)}>
                    <Settings size={20} />
                    <span>Pengaturan</span>
                  </Link>
                )}
              </nav>
            </aside>
          </>
        )}

        <main className={`flex-1 min-w-0 ${isPOS ? 'h-screen overflow-hidden' : ''}`}>
          {!isPOS && (
            <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-10">
              <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <button
                    className="md:hidden p-2 -ml-2 text-gray-600 dark:text-gray-300"
                    onClick={() => setMobileMenuOpen(true)}
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
                  </button>
                  <div className="flex-1 overflow-hidden">
                    <Breadcrumbs />
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {/* Theme Toggle */}
                  <button
                    className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors"
                    onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                    title={theme === 'dark' ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
                  >
                    {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                  </button>

                  <div className="h-6 w-px bg-gray-200 dark:bg-gray-700 mx-1"></div>

                  {!token ? (
                    <>
                      <Link className="px-3 py-2 rounded bg-blue-600 text-white" to="/login">Masuk</Link>
                      <Link className="px-3 py-2 rounded border dark:border-gray-600" to="/register">Daftar</Link>
                    </>
                  ) : (
                    <div className="relative" ref={profileRef}>
                      <button
                        onClick={() => setProfileOpen(!profileOpen)}
                        className="flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-700 py-1 px-2 rounded-lg transition-colors border dark:border-gray-700"
                      >
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-sm">
                          {userName ? userName.charAt(0).toUpperCase() : 'A'}
                        </div>
                        <div className="text-left hidden md:block">
                          <div className="text-sm font-medium leading-none">{userName}</div>
                          <div className="text-xs text-gray-500">{userEmail}</div>
                        </div>
                        <ChevronDown size={14} className="text-gray-400" />
                      </button>

                      {/* Dropdown */}
                      {profileOpen && (
                        <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-xl border dark:border-gray-700 py-1 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                          <Link
                            to="/profil"
                            onClick={() => setProfileOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                          >
                            <User size={16} />
                            Profil Saya
                          </Link>
                          <div className="border-t dark:border-gray-700 my-1"></div>
                          <button
                            onClick={logout}
                            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 text-left"
                          >
                            <LogOut size={16} />
                            Keluar
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </header>
          )}

          <div className={isPOS ? 'h-full' : 'max-w-7xl mx-auto p-2 md:p-4'}>
            <Outlet />
          </div>
        </main>
      </div>
      <Toast />
      <LoadingOverlay />
    </div>
  )
}

export default App
