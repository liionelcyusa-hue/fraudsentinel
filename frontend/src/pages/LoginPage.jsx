import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Shield, Eye, EyeOff, AlertCircle, ArrowLeft } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const [email, setEmail]       = useState('sarah@fraudsentinel.io')
  const [password, setPassword] = useState('Admin123!')
  const [showPw, setShowPw]     = useState(false)
  const [error, setError]       = useState('')
  const { login, loading }      = useAuth()
  const navigate                = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const res = await login(email, password)
    if (res?.success) navigate('/dashboard')
    else setError(res?.message || 'Login failed')
  }

  return (
    <div className="min-h-screen bg-grid flex items-center justify-center px-4 relative" style={{ background: 'var(--bg-base)' }}>
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(0,212,255,0.06) 0%, transparent 70%)' }} />
      </div>

      <div className="relative w-full max-w-md">
        {/* Back to home */}
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-text-muted hover:text-text-primary transition-colors mb-8">
          <ArrowLeft size={15} /> Back to Home
        </Link>

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-glow)' }}>
            <Shield size={32} className="text-accent-cyan" style={{ filter: 'drop-shadow(0 0 10px #00D4FF)' }} />
          </div>
          <h1 className="font-orbitron font-bold text-2xl tracking-wider">
            <span className="text-accent-cyan text-glow-cyan">FRAUD</span>
            <span className="text-text-primary">SENTINEL</span>
          </h1>
          <p className="text-text-muted text-sm mt-1 font-mono">ANALYST AUTHENTICATION</p>
        </div>

        {/* Card */}
        <div className="card-cyber p-8">
          <h2 className="font-orbitron text-base font-bold text-text-primary mb-6 tracking-wide">SIGN IN</h2>

          {error && (
            <div className="flex items-center gap-2 mb-5 p-3 rounded-lg"
              style={{ background: 'rgba(255,45,85,0.08)', border: '1px solid rgba(255,45,85,0.3)' }}>
              <AlertCircle size={15} className="text-accent-red flex-shrink-0" />
              <span className="text-sm text-accent-red">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-orbitron uppercase tracking-widest text-text-muted mb-2">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="analyst@fraudsentinel.io" required
                className="w-full px-4 py-3 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-orbitron uppercase tracking-widest text-text-muted mb-2">Password</label>
              <div className="relative">
                <input type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••" required className="w-full px-4 py-3 text-sm font-mono pr-11" />
                <button type="button" onClick={() => setShowPw(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors">
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading}
              className="w-full py-3 rounded-lg font-orbitron text-sm font-bold tracking-widest transition-all duration-200 hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed mt-2"
              style={{
                background: loading ? 'var(--bg-elevated)' : 'linear-gradient(135deg, #00D4FF, #0099BB)',
                color: '#050B18',
                boxShadow: loading ? 'none' : 'var(--glow-cyan)',
              }}>
              {loading ? 'AUTHENTICATING...' : 'ACCESS SYSTEM'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t text-center" style={{ borderColor: 'var(--border-glow)' }}>
            <p className="text-sm text-text-muted">
              No account?{' '}
              <Link to="/register" className="text-accent-cyan hover:text-glow-cyan transition-colors font-medium">
                Create one here →
              </Link>
            </p>
          </div>
        </div>

        {/* Demo credentials */}
        <div className="mt-4 p-4 rounded-lg text-xs font-mono" style={{ background: 'rgba(0,212,255,0.04)', border: '1px solid var(--border-glow)' }}>
          <div className="text-accent-cyan mb-1 font-orbitron tracking-widest text-xs">// DEMO ACCOUNTS</div>
          {[
            { email: 'sarah@fraudsentinel.io',  role: 'superadmin' },
            { email: 'marcus@fraudsentinel.io', role: 'supervisor' },
            { email: 'priya@fraudsentinel.io',  role: 'analyst' },
          ].map(d => (
            <div key={d.email} className="flex justify-between text-text-muted py-0.5">
              <button type="button" onClick={() => { setEmail(d.email); setPassword('Admin123!') }}
                className="hover:text-accent-cyan transition-colors text-left">{d.email}</button>
              <span className="badge badge-low">{d.role}</span>
            </div>
          ))}
          <div className="text-text-muted mt-1">Password: <span className="text-text-primary">Admin123!</span> (all accounts)</div>
        </div>
      </div>
    </div>
  )
}
