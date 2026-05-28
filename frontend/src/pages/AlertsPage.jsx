import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Zap, MapPin, Monitor, TrendingUp, Activity, ShieldAlert, CheckCircle, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../lib/api'
import { formatCurrency, formatRelative } from '../lib/utils'

const ICONS = { velocity:Zap, geo_anomaly:MapPin, device_mismatch:Monitor, amount_spike:TrendingUp, pattern_breach:Activity }
const SEV_ORDER  = ['critical','high','medium','low']
const SEV_COLORS = { critical:'#FF2D55', high:'#FF6B2B', medium:'#00D4FF', low:'#00FF94' }

function ConfirmDialog({ msg, onOk, onCancel }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onCancel}/>
      <div className="relative card-cyber p-6 w-80 space-y-4">
        <h3 className="font-orbitron text-sm font-bold text-text-primary">CONFIRM</h3>
        <p className="text-sm text-text-muted">{msg}</p>
        <div className="flex gap-3">
          <button onClick={onOk} className="flex-1 py-2 rounded-lg text-xs font-orbitron tracking-wider" style={{ background:'rgba(0,212,255,0.12)', color:'#00D4FF', border:'1px solid rgba(0,212,255,0.3)' }}>CONFIRM</button>
          <button onClick={onCancel} className="flex-1 py-2 rounded-lg text-xs font-orbitron tracking-wider" style={{ background:'var(--bg-elevated)', color:'var(--text-muted)' }}>CANCEL</button>
        </div>
      </div>
    </div>
  )
}

function AlertCard({ alert, onResolve }) {
  const [conf, setConf] = useState(false)
  const Icon = ICONS[alert.alert_type] || ShieldAlert
  const c    = SEV_COLORS[alert.severity] || '#4A7FA5'
  const pct  = parseFloat(alert.confidence_score||0)
  const circ = 2 * Math.PI * 18
  const dash = ((pct/100)*circ).toFixed(1)
  return (
    <>
      {conf && <ConfirmDialog msg={`Resolve this ${alert.alert_type?.replace(/_/g,' ')} alert?`} onOk={()=>{onResolve(alert.id);setConf(false)}} onCancel={()=>setConf(false)}/>}
      <div className="card-cyber p-4 space-y-3 transition-all" style={{ borderColor:`${c}25`, opacity:alert.is_resolved?0.5:1 }}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg" style={{ background:`${c}12` }}><Icon size={13} style={{ color:c }}/></div>
            <div>
              <div className="text-xs font-orbitron font-bold uppercase tracking-wide" style={{ color:c }}>{alert.alert_type?.replace(/_/g,' ')}</div>
              <div className="text-xs text-text-muted font-mono">{formatRelative(alert.created_at)}</div>
            </div>
          </div>
          <svg width="42" height="42" viewBox="0 0 42 42" className="flex-shrink-0">
            <circle cx="21" cy="21" r="18" fill="none" stroke="var(--bg-elevated)" strokeWidth="4"/>
            <circle cx="21" cy="21" r="18" fill="none" stroke={c} strokeWidth="4"
              strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" transform="rotate(-90 21 21)"
              style={{ filter:`drop-shadow(0 0 3px ${c})` }}/>
            <text x="21" y="25" textAnchor="middle" fill={c} fontSize="9" fontFamily="JetBrains Mono" fontWeight="bold">{pct.toFixed(0)}%</text>
          </svg>
        </div>
        <div>
          <div className="text-sm font-medium text-text-primary truncate">{alert.full_name}</div>
          <div className="flex items-center justify-between text-xs mt-0.5">
            <span className="text-text-muted font-mono">{formatCurrency(alert.amount,'USD')}</span>
            {alert.is_resolved && <span className="text-accent-green flex items-center gap-1 text-xs"><CheckCircle size={10}/> resolved</span>}
          </div>
        </div>
        {!alert.is_resolved && (
          <button onClick={()=>setConf(true)} className="w-full py-1.5 rounded-lg text-xs font-orbitron tracking-wider transition-all hover:opacity-80"
            style={{ background:`${c}12`, color:c, border:`1px solid ${c}28` }}>RESOLVE</button>
        )}
      </div>
    </>
  )
}

export default function AlertsPage() {
  const qc = useQueryClient()
  const [view, setView] = useState('board')
  const [page, setPage] = useState(1)
  const [fSev, setFSev] = useState('')
  const [fRes, setFRes] = useState('false')

  const { data, isLoading } = useQuery({
    queryKey: ['alerts', page, fSev, fRes, view],
    queryFn: () => {
      const p = new URLSearchParams({ page, limit: view==='board'?200:20 })
      if (fSev) p.set('severity', fSev)
      if (fRes !== '') p.set('is_resolved', fRes)
      return api.get(`/alerts?${p}`).then(r => r.data)
    },
    keepPreviousData: true,
  })

  const resolve = useMutation({ mutationFn:(id)=>api.patch(`/alerts/${id}/resolve`), onSuccess:()=>qc.invalidateQueries(['alerts']) })

  const alerts = data?.data || [], total = data?.total || 0, pages = Math.ceil(total/20)
  const bySev  = SEV_ORDER.reduce((a,s) => ({ ...a, [s]: alerts.filter(x=>x.severity===s) }), {})

  return (
    <div className="p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-orbitron text-xl font-bold text-text-primary tracking-wider">FRAUD ALERTS</h1>
          <p className="text-xs font-mono text-text-muted mt-0.5">{total} alerts</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex rounded-lg overflow-hidden" style={{ border:'1px solid var(--border-glow)' }}>
            {['board','table'].map(v => (
              <button key={v} onClick={()=>setView(v)} className="px-4 py-2 text-xs font-orbitron uppercase tracking-wider transition-colors"
                style={{ background:view===v?'var(--bg-elevated)':'var(--bg-surface)', color:view===v?'#00D4FF':'var(--text-muted)' }}>{v}</button>
            ))}
          </div>
          <select value={fSev} onChange={e=>{setFSev(e.target.value);setPage(1)}} className="px-3 py-2 text-xs">
            <option value="">All Severity</option>
            {SEV_ORDER.map(s=><option key={s} value={s}>{s.toUpperCase()}</option>)}
          </select>
          <select value={fRes} onChange={e=>{setFRes(e.target.value);setPage(1)}} className="px-3 py-2 text-xs">
            <option value="false">Unresolved</option>
            <option value="true">Resolved</option>
            <option value="">All</option>
          </select>
        </div>
      </div>

      {/* Board */}
      {view==='board' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {SEV_ORDER.map(sev => {
            const c = SEV_COLORS[sev], items = bySev[sev]||[]
            return (
              <div key={sev} className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <span className="font-orbitron text-xs font-bold uppercase tracking-widest" style={{ color:c }}>{sev}</span>
                  <span className="badge text-xs" style={{ background:`${c}12`, color:c, borderColor:`${c}30` }}>{items.length}</span>
                </div>
                <div className="space-y-3 min-h-20">
                  {isLoading ? Array(2).fill(0).map((_,i)=>(
                    <div key={i} className="card-cyber p-4 animate-pulse space-y-2">
                      <div className="h-3 rounded" style={{ background:'var(--bg-elevated)', width:'60%' }}/>
                      <div className="h-3 rounded" style={{ background:'var(--bg-elevated)', width:'80%' }}/>
                    </div>
                  )) : items.length===0 ? (
                    <div className="card-cyber p-5 text-center text-xs text-text-muted font-mono">No {sev} alerts</div>
                  ) : items.map(a => <AlertCard key={a.id} alert={a} onResolve={id=>resolve.mutate(id)}/>)}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Table */}
      {view==='table' && (
        <div className="card-cyber overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ background:'var(--bg-elevated)', borderBottom:'1px solid var(--border-glow)' }}>
                  {['ID','Type','Severity','Confidence','User','Amount','Time','Status','Action'].map(h=>(
                    <th key={h} className="px-4 py-3 text-left text-xs font-orbitron uppercase tracking-widest text-text-muted whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? Array(8).fill(0).map((_,i)=>(
                  <tr key={i} className="border-b" style={{ borderColor:'var(--border-glow)' }}>
                    {Array(9).fill(0).map((_,j)=><td key={j} className="px-4 py-3"><div className="h-4 rounded animate-pulse" style={{ background:'var(--bg-elevated)', width:'70%' }}/></td>)}
                  </tr>
                )) : alerts.map(a => {
                  const Icon = ICONS[a.alert_type]||ShieldAlert
                  const c = SEV_COLORS[a.severity]||'#4A7FA5'
                  return (
                    <tr key={a.id} className="border-b table-row-cyber" style={{ borderColor:'var(--border-glow)', opacity:a.is_resolved?0.5:1 }}>
                      <td className="px-4 py-3 font-mono text-xs text-text-muted">#{a.id}</td>
                      <td className="px-4 py-3"><div className="flex items-center gap-2"><Icon size={13} style={{ color:c }}/><span className="text-xs text-text-primary">{a.alert_type?.replace(/_/g,' ')}</span></div></td>
                      <td className="px-4 py-3"><span className={`badge badge-${a.severity}`} style={a.severity==='critical'?{boxShadow:`0 0 8px ${c}50`}:{}}>{a.severity?.toUpperCase()}</span></td>
                      <td className="px-4 py-3 font-mono text-sm" style={{ color:c }}>{parseFloat(a.confidence_score||0).toFixed(1)}%</td>
                      <td className="px-4 py-3 text-sm text-text-primary">{a.full_name}</td>
                      <td className="px-4 py-3 font-mono text-sm">{formatCurrency(a.amount,'USD')}</td>
                      <td className="px-4 py-3 text-xs text-text-muted font-mono whitespace-nowrap">{formatRelative(a.created_at)}</td>
                      <td className="px-4 py-3">{a.is_resolved?<span className="text-xs text-accent-green flex items-center gap-1"><CheckCircle size={12}/> Resolved</span>:<span className="text-xs text-text-muted">Open</span>}</td>
                      <td className="px-4 py-3">
                        {!a.is_resolved&&<button onClick={()=>resolve.mutate(a.id)} className="text-xs px-2 py-1 rounded transition-all hover:opacity-80" style={{ background:'rgba(0,212,255,0.1)', color:'#00D4FF', border:'1px solid rgba(0,212,255,0.2)' }}>Resolve</button>}
                      </td>
                    </tr>
                  )
                })}
                {!isLoading&&!alerts.length&&<tr><td colSpan={9} className="px-4 py-16 text-center text-text-muted text-sm">No alerts found.</td></tr>}
              </tbody>
            </table>
          </div>
          {view==='table'&&pages>1&&(
            <div className="flex items-center justify-between px-4 py-3 border-t" style={{ borderColor:'var(--border-glow)' }}>
              <span className="text-xs text-text-muted font-mono">Page {page} of {pages}</span>
              <div className="flex gap-2">
                <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className="p-1.5 rounded hover:bg-bg-elevated disabled:opacity-30 text-text-muted"><ChevronLeft size={15}/></button>
                <button onClick={()=>setPage(p=>Math.min(pages,p+1))} disabled={page>=pages} className="p-1.5 rounded hover:bg-bg-elevated disabled:opacity-30 text-text-muted"><ChevronRight size={15}/></button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
