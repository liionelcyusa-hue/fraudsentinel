import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AreaChart, Area, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'
import { ComposableMap, Geographies, Geography, Marker, ZoomableGroup } from 'react-simple-maps'
import { TrendingUp, TrendingDown, ShieldAlert, XCircle, DollarSign } from 'lucide-react'
import api from '../lib/api'
import { formatCurrency, formatRelative, formatNumber, getInitials, getProbColor, getRiskColor } from '../lib/utils'

const GEO_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json'
const SEV_COLORS = { critical:'#FF2D55', high:'#FF6B2B', medium:'#00D4FF', low:'#00FF94' }

const DarkTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="px-3 py-2 rounded-lg text-xs font-mono" style={{ background:'rgba(5,11,24,0.97)', border:'1px solid var(--border-glow)' }}>
      <div className="text-text-muted mb-1">{label}</div>
      {payload.map((p,i) => <div key={i} style={{ color: p.color }}>{p.name}: {p.value}</div>)}
    </div>
  )
}

function KPICard({ label, value, icon: Icon, change, color, pulse }) {
  return (
    <div className="card-cyber p-5 relative overflow-hidden" style={{ borderColor:`${color}22` }}>
      <div className="absolute inset-0 pointer-events-none" style={{ background:`radial-gradient(circle at top right,${color}08,transparent 60%)` }} />
      <div className="flex items-start justify-between mb-3">
        <div className="text-xs font-orbitron uppercase tracking-widest text-text-muted">{label}</div>
        <div className={`p-2 rounded-lg ${pulse ? 'pulse-ring' : ''}`} style={{ background:`${color}15` }}>
          <Icon size={17} style={{ color }} />
        </div>
      </div>
      <div className="text-3xl font-orbitron font-bold mb-2" style={{ color, textShadow:`0 0 20px ${color}50` }}>
        {value}
      </div>
      {change !== undefined && (
        <div className={`flex items-center gap-1 text-xs font-mono ${change >= 0 ? 'text-accent-red' : 'text-accent-green'}`}>
          {change >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
          {Math.abs(change)}% vs yesterday
        </div>
      )}
    </div>
  )
}

function LiveRow({ txn }) {
  const c = { approved:'#00FF94', flagged:'#FF6B2B', blocked:'#FF2D55', pending:'#00D4FF' }[txn.status] || '#00D4FF'
  const prob = txn.fraud_probability || 0
  return (
    <div className="flex items-center gap-3 px-4 py-2.5 border-b slide-in hover:bg-bg-elevated transition-colors cursor-default"
      style={{ borderColor:'var(--border-glow)' }}>
      <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
        style={{ background:`${getRiskColor(txn.risk_score||0)}18`, color:getRiskColor(txn.risk_score||0), border:`1px solid ${getRiskColor(txn.risk_score||0)}35` }}>
        {getInitials(txn.full_name)}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-medium text-text-primary truncate">{txn.merchant_name}</div>
        <div className="text-xs text-text-muted truncate">{txn.full_name}</div>
      </div>
      <div className="text-right flex-shrink-0 space-y-1">
        <div className="text-xs font-mono font-semibold text-text-primary">{formatCurrency(txn.amount, txn.currency)}</div>
        <div className="flex items-center gap-1">
          <div className="w-14 h-1 rounded-full overflow-hidden" style={{ background:'var(--bg-elevated)' }}>
            <div className="h-full rounded-full" style={{ width:`${prob*100}%`, background:getProbColor(prob) }} />
          </div>
          <span className="text-xs font-mono" style={{ color:getProbColor(prob) }}>{(prob*100).toFixed(0)}%</span>
        </div>
      </div>
      <span className={`badge badge-${txn.status} flex-shrink-0`}>{txn.status?.toUpperCase()}</span>
    </div>
  )
}

function TxnIcon({ size, style }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" style={style}><path d="M21 7H3M21 7l-4-4M21 7l-4 4M3 17h18M3 17l4 4M3 17l4-4"/></svg>
}

export default function DashboardPage() {
  const [mapTip, setMapTip] = useState(null)

  const { data: stats } = useQuery({ queryKey:['dash-stats'],  queryFn:() => api.get('/dashboard/stats').then(r=>r.data.data), refetchInterval:10000 })
  const { data: feed  } = useQuery({ queryKey:['dash-feed'],   queryFn:() => api.get('/dashboard/live-feed').then(r=>r.data.data), refetchInterval:5000 })
  const { data: geo   } = useQuery({ queryKey:['dash-geo'],    queryFn:() => api.get('/dashboard/geo-data').then(r=>r.data.data), refetchInterval:30000 })
  const { data: trends} = useQuery({ queryKey:['dash-trends'], queryFn:() => api.get('/dashboard/trends').then(r=>r.data.data), refetchInterval:60000 })
  const { data: sev   } = useQuery({ queryKey:['dash-sev'],    queryFn:() => api.get('/dashboard/alert-severity').then(r=>r.data.data), refetchInterval:30000 })

  const s    = stats || {}
  const rows = feed  || []
  const geos = geo   || []
  const trendData  = (trends||[]).map(d => ({ date:d.date?.slice(5)||'', Fraudulent:+d.fraudulent||0, Approved:+d.approved||0 }))
  const sevData    = (sev||[]).map(d => ({ name:d.severity?.toUpperCase(), value:+d.count||0, color:SEV_COLORS[d.severity]||'#4A7FA5' }))
  const totalAlerts = sevData.reduce((a,d) => a+d.value, 0)

  return (
    <div className="p-6 space-y-5">
      {/* KPIs */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <KPICard label="Transactions Today" value={formatNumber(s.total_transactions_today||0)} icon={TxnIcon} change={s.changes?.total} color="#00D4FF" />
        <KPICard label="Fraud Detected"     value={formatNumber(s.fraud_detected||0)} icon={ShieldAlert} change={s.changes?.fraud} color="#FF6B2B" pulse />
        <KPICard label="Blocked"            value={formatNumber(s.blocked_count||0)} icon={XCircle} change={s.changes?.blocked} color="#FF2D55" />
        <KPICard label="Revenue at Risk"    value={formatCurrency(s.revenue_at_risk||0)} icon={DollarSign} color="#FF6B2B" pulse />
      </div>

      {/* Map + Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 card-cyber overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b" style={{ borderColor:'var(--border-glow)' }}>
            <span className="font-orbitron text-sm font-bold text-text-primary tracking-wider">GLOBAL THREAT MAP</span>
            <div className="flex items-center gap-3">
              {Object.entries(SEV_COLORS).map(([k,c]) => (
                <div key={k} className="flex items-center gap-1 text-xs font-mono">
                  <div className="w-2 h-2 rounded-full" style={{ background:c }} />
                  <span className="text-text-muted">{k}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="relative" style={{ height:300 }}>
            <ComposableMap projectionConfig={{ scale:145 }} style={{ width:'100%', height:'100%' }}>
              <ZoomableGroup>
                <Geographies geography={GEO_URL}>
                  {({ geographies }) => geographies.map(g => (
                    <Geography key={g.rsmKey} geography={g} fill="#0A1628" stroke="#1A3A5C" strokeWidth={0.5}
                      style={{ default:{outline:'none'}, hover:{fill:'#0F2040',outline:'none'}, pressed:{outline:'none'} }} />
                  ))}
                </Geographies>
                {geos.map((pt, i) => {
                  const c = SEV_COLORS[pt.severity]||'#00D4FF'
                  const r = pt.severity==='critical'?10:pt.severity==='high'?7:pt.severity==='medium'?5:3
                  return (
                    <Marker key={i} coordinates={[+pt.lng, +pt.lat]}>
                      <circle r={r} fill={c} fillOpacity={0.7} stroke={c} strokeWidth={1.5} strokeOpacity={0.4}
                        style={{ cursor:'pointer' }}
                        onMouseEnter={() => setMapTip(pt)}
                        onMouseLeave={() => setMapTip(null)} />
                      {pt.severity==='critical' && <circle r={r+5} fill="none" stroke={c} strokeWidth={1} strokeOpacity={0.25} style={{ animation:'pulseDot 1.5s ease-in-out infinite' }} />}
                    </Marker>
                  )
                })}
              </ZoomableGroup>
            </ComposableMap>
            {mapTip && (
              <div className="absolute top-3 left-3 px-3 py-2 rounded-lg text-xs font-mono pointer-events-none"
                style={{ background:'rgba(5,11,24,0.96)', border:'1px solid var(--border-glow)' }}>
                <div className="font-bold text-text-primary">{mapTip.country}</div>
                <div className="text-text-muted">{mapTip.count} alerts · {mapTip.severity?.toUpperCase()}</div>
              </div>
            )}
          </div>
        </div>

        {/* Live feed */}
        <div className="card-cyber flex flex-col overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-3 border-b flex-shrink-0" style={{ borderColor:'var(--border-glow)' }}>
            <span className="font-orbitron text-sm font-bold text-text-primary tracking-wider">LIVE FEED</span>
            <div className="w-2 h-2 rounded-full bg-accent-red animate-blink" />
          </div>
          <div className="flex-1 overflow-y-auto">
            {rows.map((t,i) => <LiveRow key={t.id||i} txn={t} />)}
            {!rows.length && <div className="flex items-center justify-center h-24 text-text-muted text-sm">No recent transactions</div>}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 card-cyber p-5">
          <div className="font-orbitron text-sm font-bold text-text-primary tracking-wider mb-4">FRAUD TRENDS — 7 DAYS</div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={trendData} margin={{ top:4, right:4, bottom:0, left:-10 }}>
              <defs>
                <linearGradient id="gF" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF6B2B" stopOpacity={0.4} /><stop offset="95%" stopColor="#FF6B2B" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gA" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00D4FF" stopOpacity={0.35} /><stop offset="95%" stopColor="#00D4FF" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tick={{ fill:'#4A7FA5', fontSize:11, fontFamily:'JetBrains Mono' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill:'#4A7FA5', fontSize:11, fontFamily:'JetBrains Mono' }} axisLine={false} tickLine={false} />
              <Tooltip content={<DarkTooltip />} />
              <Area type="monotone" dataKey="Fraudulent" stroke="#FF6B2B" strokeWidth={2} fill="url(#gF)" style={{ filter:'drop-shadow(0 0 4px #FF6B2B)' }} animationDuration={1200} />
              <Area type="monotone" dataKey="Approved"   stroke="#00D4FF" strokeWidth={2} fill="url(#gA)" style={{ filter:'drop-shadow(0 0 4px #00D4FF)' }} animationDuration={1200} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card-cyber p-5">
          <div className="font-orbitron text-sm font-bold text-text-primary tracking-wider mb-3">ALERT SEVERITY</div>
          <div className="relative">
            <ResponsiveContainer width="100%" height={170}>
              <PieChart>
                <Pie data={sevData} innerRadius={52} outerRadius={72} paddingAngle={3} dataKey="value" animationDuration={1200}>
                  {sevData.map((e,i) => <Cell key={i} fill={e.color} stroke="var(--bg-base)" strokeWidth={2} />)}
                </Pie>
                <Tooltip content={<DarkTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <div className="font-orbitron text-2xl font-bold text-text-primary">{totalAlerts}</div>
                <div className="text-xs text-text-muted font-mono">OPEN</div>
              </div>
            </div>
          </div>
          <div className="space-y-1.5 mt-1">
            {sevData.map(d => (
              <div key={d.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ background:d.color }} />
                  <span className="font-mono text-text-muted">{d.name}</span>
                </div>
                <span className="font-mono font-bold" style={{ color:d.color }}>{d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
