import React from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, useNavigate } from 'react-router-dom'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceDot } from 'recharts'
import { ArrowLeft, Monitor, Flag, ShieldOff } from 'lucide-react'
import api from '../lib/api'
import { formatCurrency, formatDate, formatRelative, getInitials, getRiskColor, getRiskLabel, getStatusBadgeClass, getProbColor, getFlagEmoji } from '../lib/utils'

const DarkTip = ({ active, payload, label }) => {
  if (!active||!payload?.length) return null
  return <div className="px-3 py-2 rounded-lg text-xs font-mono" style={{ background:'rgba(5,11,24,0.97)', border:'1px solid var(--border-glow)' }}><div className="text-text-muted">{label}</div><div style={{ color:'#00D4FF' }}>${parseFloat(payload[0]?.value||0).toFixed(2)}</div></div>
}

function Gauge({ score }) {
  const numericScore = Number(score) || 0
  const c = getRiskColor(numericScore)
  const r = 48, cx = 60, cy = 60
  const toRad = d => d * Math.PI / 180
  const polar = a => ({ x: cx + r * Math.cos(toRad(a)), y: cy + r * Math.sin(toRad(a)) })
  const startA = -135, endA = -135 + (numericScore/100) * 270
  const s = polar(startA), e = polar(endA)
  const large = endA - startA > 180 ? 1 : 0
  const bg1 = polar(startA), bg2 = polar(135)
  return (
    <div className="flex flex-col items-center">
      <svg width="120" height="88" viewBox="0 0 120 88">
        <path d={`M ${bg1.x} ${bg1.y} A ${r} ${r} 0 1 1 ${bg2.x} ${bg2.y}`} fill="none" stroke="var(--bg-elevated)" strokeWidth="8" strokeLinecap="round"/>
        {numericScore>0&&<path d={`M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`} fill="none" stroke={c} strokeWidth="8" strokeLinecap="round" style={{ filter:`drop-shadow(0 0 6px ${c})` }}/>}
        <text x="60" y="68" textAnchor="middle" fill={c} fontSize="16" fontFamily="JetBrains Mono" fontWeight="bold">{numericScore.toFixed(0)}</text>
      </svg>
      <div className="text-xs font-orbitron font-bold tracking-wider -mt-1" style={{ color:c }}>{getRiskLabel(numericScore)}</div>
    </div>
  )
}

export default function UserProfilePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['user', id],
    queryFn: () => api.get(`/users/${id}`).then(r => r.data.data),
  })

  const flagMut = useMutation({
    mutationFn: f => api.patch(`/users/${id}/flag`, { is_flagged:f }),
    onSuccess: () => qc.invalidateQueries(['user', id]),
  })

  if (isLoading) return (
    <div className="p-6 animate-pulse space-y-4">
      <div className="h-8 w-32 rounded" style={{ background:'var(--bg-elevated)' }}/>
      <div className="grid grid-cols-3 gap-4">
        <div className="h-64 card-cyber"/>
        <div className="col-span-2 h-64 card-cyber"/>
      </div>
    </div>
  )
  if (!data) return <div className="p-6 text-center text-text-muted font-orbitron">USER NOT FOUND</div>

  const rc = getRiskColor(data.risk_score||0)

  // Spending chart data
  const byDate = {}, fraudDates = {}
  ;(data.transactions||[]).forEach(t => {
    const d = formatDate(t.created_at,'MM/dd')
    byDate[d]  = (byDate[d]||0) + parseFloat(t.amount||0)
    if (['flagged','blocked'].includes(t.status)) fraudDates[d] = true
  })
  const chartData = Object.entries(byDate).slice(-30).map(([date, amount]) => ({ date, amount:parseFloat(amount.toFixed(2)), isFraud:!!fraudDates[date] }))

  return (
    <div className="p-6 space-y-5">
      <button onClick={()=>navigate('/users')} className="flex items-center gap-2 text-sm text-text-muted hover:text-text-primary transition-colors">
        <ArrowLeft size={15}/> Back to Users
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left */}
        <div className="space-y-4">
          <div className="card-cyber p-5 text-center space-y-3">
            <div className="relative inline-block">
              <div className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold mx-auto"
                style={{ background:`${rc}12`, color:rc, border:`3px solid ${rc}50`, boxShadow:`0 0 20px ${rc}25` }}>
                {getInitials(data.full_name)}
              </div>
              {data.is_flagged && (
                <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center" style={{ background:'#FF6B2B', boxShadow:'0 0 8px rgba(255,107,43,0.6)' }}>
                  <Flag size={12} className="text-white"/>
                </div>
              )}
            </div>
            <div>
              <h2 className="font-orbitron font-bold text-text-primary">{data.full_name}</h2>
              <div className="text-xs text-text-muted font-mono">{data.email}</div>
              <div className="text-xs text-text-muted">{data.phone}</div>
              <div className="text-xs text-text-muted">{getFlagEmoji(data.country)} {data.country}</div>
            </div>
            <Gauge score={data.risk_score||0}/>
            <button onClick={()=>flagMut.mutate(!data.is_flagged)}
              className="w-full py-2 rounded-lg text-xs font-orbitron tracking-wider transition-all hover:opacity-80"
              style={data.is_flagged
                ? { background:'rgba(0,255,148,0.1)', color:'#00FF94', border:'1px solid rgba(0,255,148,0.3)' }
                : { background:'rgba(255,107,43,0.1)', color:'#FF6B2B', border:'1px solid rgba(255,107,43,0.3)' }
              }>
              {data.is_flagged
                ? <span className="flex items-center justify-center gap-1"><ShieldOff size={12}/> Clear Flag</span>
                : <span className="flex items-center justify-center gap-1"><Flag size={12}/> Flag User</span>}
            </button>
          </div>

          {/* Devices */}
          <div className="card-cyber p-4 space-y-2">
            <div className="text-xs font-orbitron uppercase tracking-widest text-text-muted mb-2">Devices</div>
            {!(data.devices||[]).length && <div className="text-xs text-text-muted">No devices on record</div>}
            {(data.devices||[]).map(d => (
              <div key={d.id} className="flex items-start gap-2 p-2.5 rounded-lg" style={{ background:'var(--bg-elevated)' }}>
                <Monitor size={13} className="text-text-muted mt-0.5 flex-shrink-0"/>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-medium text-text-primary truncate">{d.os}</span>
                    <span className={`badge text-xs ${d.is_trusted?'badge-approved':'badge-flagged'}`}>{d.is_trusted?'Trusted':'Unknown'}</span>
                  </div>
                  <div className="text-xs text-text-muted">{d.browser}</div>
                  <div className="text-xs text-text-muted font-mono truncate">{d.device_hash?.slice(0,16)}...</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right */}
        <div className="lg:col-span-2 space-y-4">
          {/* Chart */}
          <div className="card-cyber p-5">
            <div className="font-orbitron text-sm font-bold text-text-primary tracking-wider mb-4">SPENDING PATTERN — 30 DAYS</div>
            {chartData.length ? (
              <ResponsiveContainer width="100%" height={170}>
                <LineChart data={chartData} margin={{ top:4, right:4, bottom:0, left:-10 }}>
                  <XAxis dataKey="date" tick={{ fill:'#4A7FA5', fontSize:10, fontFamily:'JetBrains Mono' }} axisLine={false} tickLine={false}/>
                  <YAxis tick={{ fill:'#4A7FA5', fontSize:10, fontFamily:'JetBrains Mono' }} axisLine={false} tickLine={false}/>
                  <Tooltip content={<DarkTip/>}/>
                  <Line type="monotone" dataKey="amount" stroke="#00D4FF" strokeWidth={2} dot={false} style={{ filter:'drop-shadow(0 0 4px #00D4FF)' }} animationDuration={1200}/>
                  {chartData.filter(d=>d.isFraud).map((d,i)=>(
                    <ReferenceDot key={i} x={d.date} y={d.amount} r={5} fill="#FF2D55" style={{ filter:'drop-shadow(0 0 4px #FF2D55)' }}/>
                  ))}
                </LineChart>
              </ResponsiveContainer>
            ) : <div className="h-40 flex items-center justify-center text-text-muted text-sm">No transaction data</div>}
            <div className="flex items-center gap-4 mt-2">
              <div className="flex items-center gap-1.5"><div className="w-4 h-0.5 rounded" style={{ background:'#00D4FF' }}/><span className="text-xs text-text-muted">Spending</span></div>
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full" style={{ background:'#FF2D55' }}/><span className="text-xs text-text-muted">Fraud incident</span></div>
            </div>
          </div>

          {/* Timeline */}
          <div className="card-cyber overflow-hidden">
            <div className="px-5 py-3 border-b" style={{ borderColor:'var(--border-glow)' }}>
              <div className="font-orbitron text-sm font-bold text-text-primary tracking-wider">
                TRANSACTION HISTORY <span className="text-xs font-mono text-text-muted">({(data.transactions||[]).length})</span>
              </div>
            </div>
            <div className="overflow-y-auto" style={{ maxHeight:360 }}>
              {!(data.transactions||[]).length && <div className="p-8 text-center text-text-muted text-sm">No transactions found.</div>}
              {(data.transactions||[]).map((t,i) => {
                const dotC = { approved:'#00FF94', flagged:'#FF6B2B', blocked:'#FF2D55', pending:'#00D4FF' }[t.status]||'#4A7FA5'
                return (
                  <div key={t.id} className="flex items-start gap-4 px-5 py-3 border-b hover:bg-bg-elevated transition-colors" style={{ borderColor:'var(--border-glow)' }}>
                    <div className="relative flex flex-col items-center flex-shrink-0 pt-1">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background:dotC, boxShadow:`0 0 6px ${dotC}60` }}/>
                      {i < (data.transactions||[]).length-1 && <div className="w-px flex-1 mt-1" style={{ background:'var(--border-glow)', minHeight:20 }}/>}
                    </div>
                    <div className="flex-1 min-w-0 pb-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-text-primary truncate">{t.merchant_name}</span>
                        <span className="font-mono text-sm font-bold flex-shrink-0" style={{ color:dotC }}>{formatCurrency(t.amount,t.currency)}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className="text-xs text-text-muted font-mono">{formatDate(t.created_at)}</span>
                        <span className={`badge badge-${t.status}`}>{t.status}</span>
                        {t.fraud_probability!=null&&<span className="text-xs font-mono" style={{ color:getProbColor(t.fraud_probability) }}>AI: {(t.fraud_probability*100).toFixed(0)}%</span>}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
