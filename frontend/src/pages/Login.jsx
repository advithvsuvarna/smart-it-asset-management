import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import { Lock, UserPlus, Mail, User, Building, Eye, EyeOff, HardDrive, Key, Shield, BarChart3, Zap } from 'lucide-react'

const FEATURES = [
  { icon: HardDrive, title: 'Asset Tracking',    desc: 'IT & Non-IT assets with auto serial numbers' },
  { icon: Key,       title: 'License Management', desc: 'Expiry alerts & compliance monitoring' },
  { icon: Shield,    title: 'Role-Based Access',  desc: 'Admin, Technician & Viewer roles' },
  { icon: BarChart3, title: 'Smart Reports',      desc: 'Export to Excel/CSV with custom date ranges' },
]

const DEMO_USERS = [
  { email: 'admin@example.com',  password: 'admin123', role: 'Admin',         color: 'from-red-500 to-red-600' },
  { email: 'tech@example.com',   password: 'tech123',  role: 'IT Technician', color: 'from-blue-500 to-blue-600' },
  { email: 'viewer@example.com', password: 'viewer123',role: 'Viewer',        color: 'from-green-500 to-green-600' },
]

export default function Login() {
  const [isSignUp, setIsSignUp]     = useState(false)
  const [email, setEmail]           = useState('')
  const [password, setPassword]     = useState('')
  const [name, setName]             = useState('')
  const [department, setDepartment] = useState('')
  const [showPass, setShowPass]     = useState(false)
  const [loading, setLoading]       = useState(false)
  const { login } = useAuth()
  const navigate  = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await login(email, password)
      toast.success('Welcome back!')
      navigate('/')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Invalid credentials')
    } finally {
      setLoading(false)
    }
  }

  const handleSignUp = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role: 'Viewer', department })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Registration failed')
      toast.success('Account created! Please sign in.')
      setIsSignUp(false)
      setPassword('')
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* ── Left Panel ─────────────────────────────────────────────────── */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-600 via-primary-700 to-indigo-800 relative overflow-hidden flex-col justify-between p-12">
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-24 -left-24 w-96 h-96 bg-white/5 rounded-full blur-3xl" />
          <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-indigo-400/10 rounded-full blur-3xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary-500/10 rounded-full blur-3xl" />
          {/* Grid pattern */}
          <div className="absolute inset-0 opacity-10"
            style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        </div>

        {/* Logo */}
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="bg-white rounded-2xl px-4 py-2 shadow-lg">
              <img
                src="/photos/elogixa-logo.png.png"
                alt="Elogixa"
                className="h-10 w-auto object-contain"
              />
            </div>
          </div>
        </div>

        {/* Hero text */}
        <div className="relative z-10 space-y-6">
          <div>
            <h2 className="text-4xl font-bold text-white leading-tight">
              Manage your IT assets<br />
              <span className="text-primary-200">smarter, faster.</span>
            </h2>
            <p className="text-primary-200 mt-4 text-lg leading-relaxed">
              A complete platform for tracking assets, managing licenses, and staying ahead of expiry dates.
            </p>
          </div>

          {/* Feature list */}
          <div className="space-y-4">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-4 group">
                <div className="w-10 h-10 bg-white/15 backdrop-blur-sm rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-white/25 transition-colors">
                  <Icon className="text-white" size={18} />
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">{title}</p>
                  <p className="text-primary-200 text-xs mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom badge */}
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2 border border-white/20">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            <span className="text-white text-sm font-medium">System Online — All services running</span>
          </div>
        </div>
      </div>

      {/* ── Right Panel ────────────────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-6 py-12">
        <div className="w-full max-w-md" style={{ animation: 'slideUp 0.3s ease-out' }}>

          {/* Mobile logo */}
          <div className="lg:hidden text-center mb-8">
            <img
              src="/photos/elogixa-logo.png.png"
              alt="Elogixa"
              className="h-12 w-auto object-contain mx-auto"
            />
          </div>

          {/* Card */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700 overflow-hidden">
            {/* Card header */}
            <div className="px-8 pt-8 pb-6 border-b border-gray-100 dark:border-gray-700">
              <div className="flex items-center gap-3 mb-1">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isSignUp ? 'bg-green-100 dark:bg-green-900/30' : 'bg-primary-100 dark:bg-primary-900/30'}`}>
                  {isSignUp
                    ? <UserPlus className="text-green-600 dark:text-green-400" size={20} />
                    : <Lock className="text-primary-600 dark:text-primary-400" size={20} />
                  }
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                    {isSignUp ? 'Create account' : 'Welcome back'}
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {isSignUp ? 'Join as a Viewer — Admin can upgrade your role' : 'Sign in to your workspace'}
                  </p>
                </div>
              </div>
            </div>

            <div className="px-8 py-6">
              {isSignUp ? (
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div>
                    <label className="label flex items-center gap-1.5"><User size={14} />Full Name</label>
                    <input type="text" value={name} onChange={e => setName(e.target.value)}
                      className="input" placeholder="John Doe" required />
                  </div>
                  <div>
                    <label className="label flex items-center gap-1.5"><Mail size={14} />Email</label>
                    <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                      className="input" placeholder="john@company.com" required />
                  </div>
                  <div>
                    <label className="label flex items-center gap-1.5"><Lock size={14} />Password</label>
                    <div className="relative">
                      <input type={showPass ? 'text' : 'password'} value={password}
                        onChange={e => setPassword(e.target.value)}
                        className="input pr-11" placeholder="Min. 6 characters" minLength={6} required />
                      <button type="button" onClick={() => setShowPass(s => !s)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                        {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="label flex items-center gap-1.5"><Building size={14} />Department</label>
                    <input type="text" value={department} onChange={e => setDepartment(e.target.value)}
                      className="input" placeholder="IT, HR, Finance..." required />
                  </div>
                  <button type="submit" disabled={loading} className="w-full btn-primary mt-2 justify-center">
                    {loading ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Creating...</span> : 'Create Account'}
                  </button>
                  <p className="text-center text-sm text-gray-500">
                    Already have an account?{' '}
                    <button type="button" onClick={() => setIsSignUp(false)} className="text-primary-600 dark:text-primary-400 font-semibold hover:underline">Sign in</button>
                  </p>
                </form>
              ) : (
                <>
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                      <label className="label">Email</label>
                      <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                        className="input" placeholder="you@company.com" required />
                    </div>
                    <div>
                      <label className="label">Password</label>
                      <div className="relative">
                        <input type={showPass ? 'text' : 'password'} value={password}
                          onChange={e => setPassword(e.target.value)}
                          className="input pr-11" placeholder="••••••••" required />
                        <button type="button" onClick={() => setShowPass(s => !s)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                          {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>
                    <button type="submit" disabled={loading} className="w-full btn-primary justify-center">
                      {loading
                        ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Signing in...</span>
                        : 'Sign In'}
                    </button>
                    <p className="text-center text-sm text-gray-500">
                      No account?{' '}
                      <button type="button" onClick={() => setIsSignUp(true)} className="text-primary-600 dark:text-primary-400 font-semibold hover:underline">Create one</button>
                    </p>
                  </form>

                  {/* Demo accounts */}
                  <div className="mt-6 pt-5 border-t border-gray-100 dark:border-gray-700">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Quick Demo Access</p>
                    <div className="space-y-2">
                      {DEMO_USERS.map(u => (
                        <button key={u.email} onClick={() => { setEmail(u.email); setPassword(u.password) }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all duration-150 group border border-transparent hover:border-gray-200 dark:hover:border-gray-600">
                          <div className={`w-7 h-7 bg-gradient-to-br ${u.color} rounded-lg flex items-center justify-center flex-shrink-0`}>
                            <span className="text-white text-xs font-bold">{u.role[0]}</span>
                          </div>
                          <div className="text-left flex-1">
                            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">{u.role}</p>
                            <p className="text-xs text-gray-400">{u.email}</p>
                          </div>
                          <span className="text-xs text-gray-400 group-hover:text-primary-500 transition-colors">Use →</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          <p className="text-center text-xs text-gray-400 mt-6">
            Smart IT Asset Management System · Enterprise Edition
          </p>
        </div>
      </div>
    </div>
  )
}
