import React, { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Search, X, ChevronLeft, ChevronRight, Copy, Plus } from 'lucide-react'
import api from '../lib/api'
import { formatCurrency, formatRelative, formatDate, getInitials, getProbColor, getRiskColor, getFlagEmoji, copyToClipboard } from '../lib/utils'

function Sheet({ txn, onClose, onAction }) {
  const [confirm, setConfirm] = useState(null)
  if (!txn) return null
  const prob = txn.fraud_probability || 0
  const probPct = Math.round(prob * 100)
  const probColor = getProbColor(prob)
  const circ = 2 * Math.PI * 40
  const dash = (prob * circ).toFixed(1)
  let features = {}
  try {
    features = txn.features_used ? (typeof txn.features_used === 'string' ? JSON.parse(txn.features_used) : txn.features_used) : {}
  } catch {
    features = {}
  }
  const featureNames = { amount_zscore:'Amount Z-Score', geo_distance_km:'Geo Distance', new_device_flag:'New Device', velocity_1hr:'Velocity 1hr', time_anomaly:'Time Anomaly', country_mismatch:'Country Mismatch' }

  const doAction = (status) => {
    if (status === 'blocked' && confirm !== 'blocked') { setConfirm('blocked'); return }
    onAction(txn.id, status); onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60" />
      <div className="relative w-full max-w-[520px] h-full overflow-y-auto flex flex-col"
        style={{ background:'var(--bg-surface)', borderLeft:'1px solid var(--border-glow)' }}
        onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 border-b" style={{ background:'var(--bg-surface)', borderColor:'var(--border-glow)' }}>
          <div>
            <div className="flex items-center gap-2">
              <span className={`badge badge-${txn.status}`}>{txn.status?.toUpperCase()}</span>
              <span className="font-mono text-xs text-text-muted">#{txn.id}</span>
            </div>
            <div className="text-xs text-text-muted font-mono mt-0.5">{formatDate(txn.created_at)}</div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-bg-elevated text-text-muted text-xl leading-none">×</button>
        </div>

        <div className="p-5 space-y-5">
          {/* Info grid */}
          <div>
            <div className="text-xs font-orbitron uppercase tracking-widest text-text-muted mb-3">Transaction Info</div>
            <div className="grid grid-cols-2 gap-2">
              {[['Merchant',txn.merchant_name],['Category',txn.merchant_category],['Amount',formatCurrency(txn.amount,txn.currency)],['Type',txn.transaction_type?.toUpperCase()],['IP',txn.ip_address],['Country',`${getFlagEmoji(txn.country)} ${txn.country}`]].map(([l,v]) => (
                <div key={l} className="p-2.5 rounded-lg" style={{ background:'var(--bg-elevated)' }}>
                  <div className="text-xs text-text-muted mb-0.5">{l}</div>
                  <div className="text-sm font-mono text-text-primary truncate">{v||'—'}</div>
                </div>
              ))}
            </div>
          </div>

          {/* AI Prediction */}
          <div>
            <div className="text-xs font-orbitron uppercase tracking-widest text-text-muted mb-3">AI Prediction</div>
            <div className="p-4 rounded-xl" style={{ background:'var(--bg-elevated)', border:`1px solid ${probColor}18` }}>
              <div className="flex items-center gap-5 mb-4">
                <svg width="100" height="100" viewBox="0 0 100 100" className="flex-shrink-0">
                  <circle cx="50" cy="50" r="40" fill="none" stroke="var(--bg-base)" strokeWidth="8"/>
                  <circle cx="50" cy="50" r="40" fill="none" stroke={probColor} strokeWidth="8"
                    strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" transform="rotate(-90 50 50)"
                    style={{ filter:`drop-shadow(0 0 6px ${probColor})` }}/>
                  <text x="50" y="47" textAnchor="middle" fill={probColor} fontSize="18" fontFamily="JetBrains Mono" fontWeight="bold">{probPct}%</text>
                  <text x="50" y="61" textAnchor="middle" fill="#4A7FA5" fontSize="9" fontFamily="JetBrains Mono">RISK</text>
                </svg>
                <div>
                  <div className="text-xs text-text-muted mb-1">Decision</div>
                  <div className={`font-orbitron font-bold text-xl tracking-wider ${txn.decision==='block'?'text-accent-red':txn.decision==='review'?'text-accent-orange':'text-accent-green'}`}>
                    {txn.decision?.toUpperCase()||'—'}
                  </div>
                  <div className="text-xs text-text-muted font-mono mt-2">{txn.model_version} · {txn.inference_time_ms}ms</div>
                </div>
              </div>
              {Object.entries(features).map(([k,v]) => (
                <div key={k} className="mb-1.5">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-text-muted">{featureNames[k]||k}</span>
                    <span className="font-mono" style={{ color:getProbColor(v) }}>{(+v*100).toFixed(0)}%</span>
                  </div>
                  <div className="h-1.5 rounded-full" style={{ background:'var(--bg-base)' }}>
                    <div className="h-full rounded-full" style={{ width:`${+v*100}%`, background:getProbColor(v) }}/>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Device */}
          <div>
            <div className="text-xs font-orbitron uppercase tracking-widest text-text-muted mb-3">Device & Location</div>
            <div className="p-3 rounded-xl space-y-2" style={{ background:'var(--bg-elevated)' }}>
              {[['OS',txn.device_info?.os||'—'],['Browser',txn.device_info?.browser||'—'],['Trusted',txn.device_info?.is_trusted?'✓ Trusted':'✗ Unknown'],['Coords',txn.location_lat?`${(+txn.location_lat).toFixed(4)}, ${(+txn.location_lng).toFixed(4)}`:'—']].map(([l,v]) => (
                <div key={l} className="flex justify-between text-xs"><span className="text-text-muted">{l}</span><span className="font-mono text-text-primary">{v}</span></div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div>
            <div className="text-xs font-orbitron uppercase tracking-widest text-text-muted mb-3">Actions</div>
            {confirm === 'blocked' ? (
              <div className="p-3 rounded-xl space-y-3" style={{ background:'rgba(255,45,85,0.08)', border:'1px solid rgba(255,45,85,0.3)' }}>
                <div className="text-sm text-accent-red font-medium">Confirm block this transaction?</div>
                <div className="flex gap-2">
                  <button onClick={() => doAction('blocked')} className="flex-1 py-2 rounded-lg text-xs font-orbitron tracking-wider" style={{ background:'#FF2D55', color:'white' }}>CONFIRM BLOCK</button>
                  <button onClick={() => setConfirm(null)} className="flex-1 py-2 rounded-lg text-xs font-orbitron tracking-wider" style={{ background:'var(--bg-elevated)', color:'var(--text-muted)' }}>CANCEL</button>
                </div>
              </div>
            ) : (
              <div className="flex gap-2">
                {[['APPROVE','approved','rgba(0,212,255,0.12)','#00D4FF'],['FLAG','flagged','rgba(255,107,43,0.12)','#FF6B2B'],['BLOCK','blocked','rgba(255,45,85,0.12)','#FF2D55']].map(([lbl,st,bg,c]) => (
                  <button key={st} onClick={() => doAction(st)} className="flex-1 py-2.5 rounded-lg text-xs font-orbitron tracking-wider transition-all hover:opacity-80"
                    style={{ background:bg, color:c, border:`1px solid ${c}30` }}>{lbl}</button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function TransactionDialog({ users, onClose, onSave, isSaving, error }) {
  const [form, setForm] = useState({
    user_id:'',
    amount:'',
    currency:'USD',
    merchant_name:'',
    merchant_category:'',
    transaction_type:'debit',
    country:'',
    device_id:'',
    ip_address:'',
  })
  const set = (key, value) => setForm(f => ({ ...f, [key]: value }))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60" />
      <form className="relative w-full max-w-2xl card-cyber p-5 space-y-4" onClick={e => e.stopPropagation()} onSubmit={e => { e.preventDefault(); onSave(form) }}>
        <div className="flex items-center justify-between">
          <h2 className="font-orbitron text-sm font-bold tracking-wider text-text-primary">ADD TRANSACTION</h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded hover:bg-bg-elevated text-text-muted"><X size={16}/></button>
        </div>
        {error && <div className="text-xs text-accent-red">{error}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <select required value={form.user_id} onChange={e => set('user_id', e.target.value)} className="px-3 py-2 text-sm sm:col-span-2">
            <option value="">Select user</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.full_name} · {u.email}</option>)}
          </select>
          <input required type="number" min="0.01" step="0.01" placeholder="Amount" value={form.amount} onChange={e => set('amount', e.target.value)} className="px-3 py-2 text-sm" />
          <input placeholder="Currency" value={form.currency} onChange={e => set('currency', e.target.value.toUpperCase())} className="px-3 py-2 text-sm" />
          <input required placeholder="Merchant" value={form.merchant_name} onChange={e => set('merchant_name', e.target.value)} className="px-3 py-2 text-sm" />
          <input placeholder="Category" value={form.merchant_category} onChange={e => set('merchant_category', e.target.value)} className="px-3 py-2 text-sm" />
          <select value={form.transaction_type} onChange={e => set('transaction_type', e.target.value)} className="px-3 py-2 text-sm">
            {['debit','credit','transfer','withdrawal'].map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}
          </select>
          <input placeholder="Country" value={form.country} onChange={e => set('country', e.target.value)} className="px-3 py-2 text-sm" />
          <input placeholder="Device ID" value={form.device_id} onChange={e => set('device_id', e.target.value)} className="px-3 py-2 text-sm" />
          <input placeholder="IP address" value={form.ip_address} onChange={e => set('ip_address', e.target.value)} className="px-3 py-2 text-sm" />
        </div>
        <button disabled={isSaving || !users.length} className="w-full py-2.5 rounded-lg text-xs font-orbitron tracking-wider disabled:opacity-50" style={{ background:'rgba(0,212,255,0.14)', color:'#00D4FF', border:'1px solid rgba(0,212,255,0.3)' }}>
          {isSaving ? 'SAVING...' : 'CREATE TRANSACTION'}
        </button>
      </form>
    </div>
  )
}

export default function TransactionsPage() {
  const qc = useQueryClient()
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState({ status:'', search:'', country:'', minAmount:'', maxAmount:'' })
  const [selected, setSelected] = useState(null)
  const [open, setOpen] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['txns', page, filters],
    queryFn: () => {
      const p = new URLSearchParams({ page, limit:20, ...Object.fromEntries(Object.entries(filters).filter(([,v])=>v)) })
      return api.get(`/transactions?${p}`).then(r => r.data)
    },
    keepPreviousData: true,
  })

  const { data: detail } = useQuery({
    queryKey: ['txn', selected],
    queryFn: () => api.get(`/transactions/${selected}`).then(r => r.data.data),
    enabled: !!selected,
  })

  const mutation = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/transactions/${id}/status`, { status }),
    onSuccess: () => { qc.invalidateQueries(['txns']); qc.invalidateQueries(['txn', selected]) },
  })

  const { data: usersData } = useQuery({
    queryKey: ['users', 'transaction-picker'],
    queryFn: () => api.get('/users?page=1&limit=500').then(r => r.data),
  })

  const createTxn = useMutation({
    mutationFn: payload => api.post('/transactions', payload),
    onSuccess: () => { setOpen(false); qc.invalidateQueries({ queryKey:['txns'] }) },
  })

  const setF = useCallback((k, v) => { setFilters(f => ({ ...f, [k]:v })); setPage(1) }, [])
  const rows = data?.data || [], total = data?.total || 0, pages = Math.ceil(total / 20)

  return (
    <div className="p-6 space-y-4">
      {open && <TransactionDialog users={usersData?.data || []} onClose={() => setOpen(false)} onSave={payload => createTxn.mutate(payload)} isSaving={createTxn.isPending} error={createTxn.error?.response?.data?.message || createTxn.error?.message} />}
      {selected && detail && (
        <Sheet txn={detail} onClose={() => setSelected(null)}
          onAction={(id, status) => mutation.mutate({ id, status })} />
      )}

      <div className="flex items-center justify-between">
        <h1 className="font-orbitron text-xl font-bold text-text-primary tracking-wider">TRANSACTIONS</h1>
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-text-muted">{total.toLocaleString()} total</span>
          <button onClick={() => setOpen(true)} className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-orbitron tracking-wider transition-all hover:opacity-80" style={{ background:'rgba(0,212,255,0.12)', color:'#00D4FF', border:'1px solid rgba(0,212,255,0.3)' }}>
            <Plus size={14}/> Add Transaction
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card-cyber p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-44">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input placeholder="Search merchant or user..." value={filters.search}
            onChange={e => setF('search', e.target.value)} className="w-full pl-8 pr-3 py-2 text-sm" />
        </div>
        <select value={filters.status} onChange={e => setF('status', e.target.value)} className="px-3 py-2 text-sm">
          <option value="">All Status</option>
          {['approved','flagged','blocked','pending'].map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
        </select>
        <input placeholder="Min $" type="number" value={filters.minAmount} onChange={e => setF('minAmount', e.target.value)} className="w-24 px-3 py-2 text-sm" />
        <input placeholder="Max $" type="number" value={filters.maxAmount} onChange={e => setF('maxAmount', e.target.value)} className="w-24 px-3 py-2 text-sm" />
        <input placeholder="Country..." value={filters.country} onChange={e => setF('country', e.target.value)} className="w-36 px-3 py-2 text-sm" />
        {Object.values(filters).some(Boolean) && (
          <button onClick={() => { setFilters({ status:'', search:'', country:'', minAmount:'', maxAmount:'' }); setPage(1) }}
            className="p-2 rounded hover:bg-bg-elevated text-text-muted hover:text-text-primary transition-colors">
            <X size={14} />
          </button>
        )}
      </div>

      {/* Table */}
      <div className="card-cyber overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ background:'var(--bg-elevated)', borderBottom:'1px solid var(--border-glow)' }}>
                {['ID','User','Merchant','Amount','Country','AI Score','Status','Time'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-orbitron uppercase tracking-widest text-text-muted whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? Array(10).fill(0).map((_,i) => (
                <tr key={i} className="border-b" style={{ borderColor:'var(--border-glow)' }}>
                  {Array(8).fill(0).map((_,j) => (
                    <td key={j} className="px-4 py-3"><div className="h-4 rounded animate-pulse" style={{ background:'var(--bg-elevated)', width:`${55+Math.random()*45}%` }}/></td>
                  ))}
                </tr>
              )) : rows.map(t => (
                <tr key={t.id} className="table-row-cyber border-b" style={{ borderColor:'var(--border-glow)' }} onClick={() => setSelected(t.id)}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-xs text-text-muted">#{t.id}</span>
                      <button onClick={e=>{e.stopPropagation();copyToClipboard(String(t.id))}} className="opacity-40 hover:opacity-100 text-text-muted hover:text-accent-cyan"><Copy size={10}/></button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                        style={{ background:`${getRiskColor(t.risk_score||0)}18`, color:getRiskColor(t.risk_score||0) }}>
                        {getInitials(t.full_name)}
                      </div>
                      <span className="text-sm text-text-primary truncate max-w-28">{t.full_name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-text-primary truncate max-w-32">{t.merchant_name}</td>
                  <td className="px-4 py-3 font-mono text-sm font-bold text-text-primary">{formatCurrency(t.amount,t.currency)}</td>
                  <td className="px-4 py-3 text-sm text-text-muted whitespace-nowrap">{getFlagEmoji(t.country)} {t.country}</td>
                  <td className="px-4 py-3">
                    {t.fraud_probability!=null ? (
                      <div className="flex items-center gap-2">
                        <div className="w-14 h-1.5 rounded-full overflow-hidden" style={{ background:'var(--bg-elevated)' }}>
                          <div className="h-full rounded-full" style={{ width:`${t.fraud_probability*100}%`, background:getProbColor(t.fraud_probability) }}/>
                        </div>
                        <span className="text-xs font-mono" style={{ color:getProbColor(t.fraud_probability) }}>{(t.fraud_probability*100).toFixed(0)}%</span>
                      </div>
                    ) : <span className="text-text-muted text-xs">—</span>}
                  </td>
                  <td className="px-4 py-3"><span className={`badge badge-${t.status}`}>{t.status?.toUpperCase()}</span></td>
                  <td className="px-4 py-3 text-xs text-text-muted font-mono whitespace-nowrap">{formatRelative(t.created_at)}</td>
                </tr>
              ))}
              {!isLoading && !rows.length && (
                <tr><td colSpan={8} className="px-4 py-16 text-center text-text-muted text-sm">No transactions found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t" style={{ borderColor:'var(--border-glow)' }}>
            <span className="text-xs text-text-muted font-mono">Page {page} of {pages}</span>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1,p-1))} disabled={page===1} className="p-1.5 rounded hover:bg-bg-elevated disabled:opacity-30 text-text-muted"><ChevronLeft size={15}/></button>
              <button onClick={() => setPage(p => Math.min(pages,p+1))} disabled={page>=pages} className="p-1.5 rounded hover:bg-bg-elevated disabled:opacity-30 text-text-muted"><ChevronRight size={15}/></button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
