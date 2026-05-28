import React, { useState, useEffect } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, ArrowLeftRight, ShieldAlert, Users, Settings, LogOut, Shield, ChevronLeft, ChevronRight, Bell } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useQuery } from '@tanstack/react-query'
import api from '../../lib/api'

const NAV = [
  { to: '/dashboard',    icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/transactions', icon: ArrowLeftRight,  label: 'Transactions' },
  { to: '/alerts',       icon: ShieldAlert,     label: 'Alerts' },
  { to: '/users',        icon: Users,           label: 'User Profiles' },
]

function Clock() {
  const [t, setT] = useState(new Date())
  useEffect(() => { const i = setInterval(() => setT(new Date()), 1000); return () => clearInterval(i) }, [])
  return <span className="font-mono text-sm text-text-muted">{t.toUTCString().slice(17, 25)} UTC</span>
}

const roleBadge = role => ({ superadmin:'badge-critical', supervisor:'badge-medium', analyst:'badge-low' }[role] || 'badge-low')

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const { admin, logout } = useAuth()
  const navigate = useNavigate()

  const { data: alertCount } = useQuery({
    queryKey: ['unresolved-count'],
    queryFn: () => api.get('/alerts?is_resolved=false&limit=1').then(r => r.data.total || 0),
    refetchInterval: 30000,
  })

  const handleLogout = async () => { await logout(); navigate('/') }

  return (
    <div className="flex h-screen bg-grid overflow-hidden" style={{ background: 'var(--bg-base)' }}>

      {/* Sidebar */}
      <aside className="flex flex-col h-full flex-shrink-0 transition-all duration-300 z-20 relative"
        style={{ width: collapsed ? 64 : 240, background: 'var(--bg-surface)', borderRight: '1px solid var(--border-glow)' }}>

        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b" style={{ borderColor: 'var(--border-glow)', minHeight: 72 }}>
          <div className="relative flex-shrink-0">
            <Shield size={26} className="text-accent-cyan" style={{ filter: 'drop-shadow(0 0 8px #00D4FF)' }} />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-accent-green pulse-dot" />
          </div>
          {!collapsed && (
            <div className="leading-none">
              <div className="font-orbitron font-bold text-sm text-accent-cyan text-glow-cyan tracking-widest">FRAUD</div>
              <div className="font-orbitron font-bold text-sm text-text-primary tracking-widest">SENTINEL</div>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 overflow-y-auto space-y-0.5 px-2">
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-md transition-all duration-150 group ${
                  isActive
                    ? 'bg-bg-elevated text-accent-cyan border-l-2 border-accent-cyan text-glow-cyan'
                    : 'text-text-muted hover:text-text-primary hover:bg-bg-elevated border-l-2 border-transparent'
                }`}>
              <Icon size={17} className="flex-shrink-0" />
              {!collapsed && <span className="text-sm font-medium">{label}</span>}
              {!collapsed && label === 'Alerts' && alertCount > 0 && (
                <span className="ml-auto badge badge-high text-xs">{alertCount > 99 ? '99+' : alertCount}</span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Admin + logout */}
        <div className="border-t p-4 space-y-2" style={{ borderColor: 'var(--border-glow)' }}>
          {!collapsed && admin && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                style={{ background: 'var(--accent-cyan)', color: '#050B18' }}>
                {admin.name?.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium text-text-primary truncate">{admin.name}</div>
                <span className={`badge ${roleBadge(admin.role)}`}>{admin.role}</span>
              </div>
            </div>
          )}
          <button onClick={handleLogout}
            className="flex items-center gap-2 w-full px-2 py-2 rounded-md text-text-muted hover:text-accent-red hover:bg-bg-elevated transition-colors text-sm">
            <LogOut size={15} />
            {!collapsed && 'Logout'}
          </button>
        </div>

        {/* Toggle btn */}
        <button onClick={() => setCollapsed(c => !c)}
          className="absolute top-20 -right-3 w-6 h-6 rounded-full flex items-center justify-center z-30"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-glow)' }}>
          {collapsed ? <ChevronRight size={11} className="text-text-muted" /> : <ChevronLeft size={11} className="text-text-muted" />}
        </button>
      </aside>

      {/* Main */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="flex items-center justify-between px-6 py-4 flex-shrink-0"
          style={{ background: 'var(--bg-surface)', borderBottom: '1px solid var(--border-glow)', minHeight: 72 }}>
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-accent-green pulse-dot" />
            <span className="text-xs font-orbitron text-accent-green text-glow-green tracking-widest">SYSTEM LIVE</span>
          </div>
          <div className="flex items-center gap-5">
            <Clock />
            <button className="relative p-2 rounded-md hover:bg-bg-elevated transition-colors">
              <Bell size={17} className="text-text-muted" />
              {alertCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-xs flex items-center justify-center text-white font-mono badge-critical">
                  {alertCount > 9 ? '9+' : alertCount}
                </span>
              )}
            </button>
            {admin && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-text-muted">{admin.name}</span>
                <span className={`badge ${roleBadge(admin.role)}`}>{admin.role?.toUpperCase()}</span>
              </div>
            )}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <div className="page-enter"><Outlet /></div>
        </main>
      </div>
    </div>
  )
}
