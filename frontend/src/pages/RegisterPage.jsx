import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Shield, Eye, EyeOff, AlertCircle, CheckCircle, ArrowLeft, User, Mail, Lock, Briefcase } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const ROLES = [
  { value: 'analyst',    label: 'Analyst',    desc: 'Review flagged transactions and alerts' },
  { value: 'supervisor', label: 'Supervisor', desc: 'Manage analysts and resolve escalations' },
  { value: 'superadmin', label: 'Super Admin',desc: 'Full system access and configuration' },
]

function PasswordStrength({ password }) {
  const checks = [
    { label: 'At least 8 characters', ok: password.length >= 8 },
    { label: 'Contains uppercase',    ok: /[A-Z]/.test(password) },
    { label: 'Contains number',       ok: /\d/.test(password) },
    { label: 'Contains symbol',       ok: /[^A-Za-z0-9]/.test(password) },
  ]
  const score = checks.filter(c => c.ok).length
  const colors = ['#FF2D55', '#FF6B2B', '#FF6B2B', '#00D4FF', '#00FF94']
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong']

  if (!password) return null
  return (
    <div className="mt-2 space-y-2">
      <div className="flex gap-1">
        {[0,1,2,3].map(i => (
          <div key={i} className="flex-1 h-1 rounded-full transition-all duration-300"
            style={{ background: i < score ? colors[score] : 'var(--bg-elevated)' }} />
        ))}
      </div>
      <div className="flex items-center justify-between">
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          {checks.map(c => (
            <div key={c.label} className="flex items-center gap-1 text-xs" style={{ color: c.ok ? '#00FF94' : 'var(--text-muted)' }}>
              <CheckCircle size={10} />
              {c.label}
            </div>
          ))}
        </div>
        <span className="text-xs font-mono" style={{ color: colors[score] }}>{labels[score]}</span>
      </div>
    </div>
  )
}

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', role: 'analyst' })
  const [showPw, setShowPw]     = useState(false)
  const [showCp, setShowCp]     = useState(false)
  const [error, setError]       = useState('')
  const [success, setSuccess]   = useState(false)
  const { register, loading }   = useAuth()
  const navigate                = useNavigate()

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.name.trim().length < 2)  return setError('Name must be at least 2 characters')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return setError('Please enter a valid email address')
    if (form.password.length < 8)     return setError('Password must be at least 8 characters')
    if (form.password !== form.confirm) return setError('Passwords do not match')

    const res = await register(form.name, form.email, form.password, form.role)
    if (res?.success) {
      setSuccess(true)
      setTimeout(() => navigate('/dashboard'), 1200)
    } else {
      setError(res?.message || 'Registration failed')
    }
  }

  return (
    <div className="min-h-screen bg-grid flex items-center justify-center px-4 py-12 relative" style={{ background: 'var(--bg-base)' }}>
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(0,212,255,0.05) 0%, transparent 70%)' }} />
      </div>

      <div className="relative w-full max-w-lg">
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
          <p className="text-text-muted text-sm mt-1 font-mono">CREATE ANALYST ACCOUNT</p>
        </div>

        <div className="card-cyber p-8">
          <h2 className="font-orbitron text-base font-bold text-text-primary mb-6 tracking-wide">REGISTER</h2>

          {success && (
            <div className="flex items-center gap-2 mb-5 p-3 rounded-lg"
              style={{ background: 'rgba(0,255,148,0.08)', border: '1px solid rgba(0,255,148,0.3)' }}>
              <CheckCircle size={15} className="text-accent-green" />
              <span className="text-sm text-accent-green">Account created! Redirecting to dashboard...</span>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 mb-5 p-3 rounded-lg"
              style={{ background: 'rgba(255,45,85,0.08)', border: '1px solid rgba(255,45,85,0.3)' }}>
              <AlertCircle size={15} className="text-accent-red flex-shrink-0" />
              <span className="text-sm text-accent-red">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Name */}
            <div>
              <label className="block text-xs font-orbitron uppercase tracking-widest text-text-muted mb-2">
                <User size={10} className="inline mr-1" />Full Name
              </label>
              <input type="text" value={form.name} onChange={e => set('name', e.target.value)}
                placeholder="Jane Smith" required minLength={2}
                className="w-full px-4 py-3 text-sm font-mono" />
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-orbitron uppercase tracking-widest text-text-muted mb-2">
                <Mail size={10} className="inline mr-1" />Email Address
              </label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)}
                placeholder="analyst@company.com" required
                className="w-full px-4 py-3 text-sm font-mono" />
            </div>

            {/* Role selector */}
            <div>
              <label className="block text-xs font-orbitron uppercase tracking-widest text-text-muted mb-2">
                <Briefcase size={10} className="inline mr-1" />Role
              </label>
              <div className="grid grid-cols-3 gap-2">
                {ROLES.map(r => (
                  <button key={r.value} type="button" onClick={() => set('role', r.value)}
                    className="p-3 rounded-lg text-left transition-all duration-150 border"
                    style={{
                      background: form.role === r.value ? 'rgba(0,212,255,0.1)' : 'var(--bg-elevated)',
                      borderColor: form.role === r.value ? 'rgba(0,212,255,0.4)' : 'var(--border-glow)',
                      boxShadow: form.role === r.value ? 'var(--glow-cyan)' : 'none',
                    }}>
                    <div className="text-xs font-orbitron font-bold tracking-wide"
                      style={{ color: form.role === r.value ? '#00D4FF' : 'var(--text-primary)' }}>
                      {r.label}
                    </div>
                    <div className="text-xs text-text-muted mt-0.5 leading-tight">{r.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-orbitron uppercase tracking-widest text-text-muted mb-2">
                <Lock size={10} className="inline mr-1" />Password
              </label>
              <div className="relative">
                <input type={showPw ? 'text' : 'password'} value={form.password}
                  onChange={e => set('password', e.target.value)}
                  placeholder="Min. 8 characters" required minLength={8}
                  className="w-full px-4 py-3 text-sm font-mono pr-11" />
                <button type="button" onClick={() => setShowPw(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors">
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <PasswordStrength password={form.password} />
            </div>

            {/* Confirm */}
            <div>
              <label className="block text-xs font-orbitron uppercase tracking-widest text-text-muted mb-2">
                <Lock size={10} className="inline mr-1" />Confirm Password
              </label>
              <div className="relative">
                <input type={showCp ? 'text' : 'password'} value={form.confirm}
                  onChange={e => set('confirm', e.target.value)}
                  placeholder="Re-enter password" required
                  className="w-full px-4 py-3 text-sm font-mono pr-11"
                  style={{
                    borderColor: form.confirm && form.password !== form.confirm
                      ? 'rgba(255,45,85,0.5)' : undefined,
                  }} />
                <button type="button" onClick={() => setShowCp(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors">
                  {showCp ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {form.confirm && form.password !== form.confirm && (
                <p className="text-xs text-accent-red mt-1">Passwords do not match</p>
              )}
            </div>

            <button type="submit" disabled={loading || success}
              className="w-full py-3 rounded-lg font-orbitron text-sm font-bold tracking-widest transition-all duration-200 hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: success ? 'rgba(0,255,148,0.2)' : loading ? 'var(--bg-elevated)' : 'linear-gradient(135deg, #00D4FF, #0099BB)',
                color: success ? '#00FF94' : '#050B18',
                boxShadow: loading || success ? 'none' : 'var(--glow-cyan)',
              }}>
              {success ? '✓ ACCOUNT CREATED' : loading ? 'CREATING ACCOUNT...' : 'CREATE ACCOUNT'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t text-center" style={{ borderColor: 'var(--border-glow)' }}>
            <p className="text-sm text-text-muted">
              Already have an account?{' '}
              <Link to="/login" className="text-accent-cyan hover:text-glow-cyan transition-colors font-medium">
                Sign in →
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
