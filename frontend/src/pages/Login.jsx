import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiFetch, getImageUrl, API_URL } from '../lib/api'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [brand, setBrand] = useState({ name: 'Laundry Admin', logo: null })
  const navigate = useNavigate()

  useEffect(() => {
    console.log('Current API_URL:', API_URL)
    const theme = localStorage.getItem('theme') || 'light'
    document.documentElement.classList.toggle('dark', theme === 'dark')

    const loadBranding = async () => {
      try {
        const res = await apiFetch('/branding')
        if (res) {
          setBrand({
            name: res.laundry_name || 'Laundry Admin',
            logo: getImageUrl(res.logo_path)
          })
        }
      } catch (e) { }
    }
    loadBranding()
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)
    try {
      const data = await apiFetch('/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      localStorage.setItem('token', data.token)
      window.dispatchEvent(new Event('storage'))
      navigate('/')
    } catch (err) {
      setError('Login gagal. Periksa email dan password.')
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 px-4">
      <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-lg shadow-md p-8">
        <div className="text-center mb-6">
          {brand.logo && <img src={brand.logo} alt="Logo" className="h-16 mx-auto mb-4 object-contain" />}
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{brand.name}</h1>
          <p className="text-gray-500 text-sm">Silakan login untuk melanjutkan</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded mb-4 text-sm dark:bg-red-900/30 dark:text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Email</label>
            <input
              type="email"
              className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700 dark:text-white"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Password</label>
            <input
              type="password"
              className="w-full border rounded px-3 py-2 dark:bg-gray-900 dark:border-gray-700 dark:text-white"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition flex justify-center items-center disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Memproses...
              </>
            ) : (
              'Masuk'
            )}
          </button>
        </form>
        <div className="mt-4 text-center text-sm">
          Belum punya akun? <Link to="/register" className="text-blue-600 hover:underline">Daftar</Link>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 text-center">Demo Login (Password: password)</h3>
          <div className="grid gap-2 text-xs text-gray-600 dark:text-gray-400">
            <div 
              onClick={() => { setEmail('owner@laundry.com'); setPassword('password') }}
              className="flex justify-between items-center bg-gray-50 dark:bg-gray-700/50 p-2 rounded cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition"
            >
              <span className="font-bold text-purple-600 dark:text-purple-400">Owner</span>
              <span className="font-mono">owner@laundry.com</span>
            </div>
            <div 
              onClick={() => { setEmail('admin.pemalang@laundry.com'); setPassword('password') }}
              className="flex justify-between items-center bg-gray-50 dark:bg-gray-700/50 p-2 rounded cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition"
            >
              <span className="font-bold text-blue-600 dark:text-blue-400">Admin Cabang</span>
              <span className="font-mono">admin.pemalang@laundry.com</span>
            </div>
            <div 
              onClick={() => { setEmail('kasir.pemalang@laundry.com'); setPassword('password') }}
              className="flex justify-between items-center bg-gray-50 dark:bg-gray-700/50 p-2 rounded cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition"
            >
              <span className="font-bold text-green-600 dark:text-green-400">Kasir</span>
              <span className="font-mono">kasir.pemalang@laundry.com</span>
            </div>
          </div>
          <p className="text-[10px] text-center text-gray-400 mt-2">Klik akun untuk auto-fill</p>
        </div>
      </div>
    </div>
  )
}
