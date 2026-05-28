import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, ExternalLink, Plus, X } from 'lucide-react'
import api from '../lib/api'
import { formatRelative, getInitials, getRiskColor, getFlagEmoji } from '../lib/utils'

function UserDialog({ onClose, onSave, isSaving, error }) {
  const [form, setForm] = useState({ full_name:'', email:'', phone:'', country:'', risk_score:0, is_flagged:false })
  const set = (key, value) => setForm(f => ({ ...f, [key]: value }))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60" />
      <form className="relative w-full max-w-lg card-cyber p-5 space-y-4" onClick={e => e.stopPropagation()} onSubmit={e => { e.preventDefault(); onSave(form) }}>
        <div className="flex items-center justify-between">
          <h2 className="font-orbitron text-sm font-bold tracking-wider text-text-primary">ADD USER PROFILE</h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded hover:bg-bg-elevated text-text-muted"><X size={16}/></button>
        </div>
        {error && <div className="text-xs text-accent-red">{error}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input required placeholder="Full name" value={form.full_name} onChange={e => set('full_name', e.target.value)} className="px-3 py-2 text-sm sm:col-span-2" />
          <input required type="email" placeholder="Email" value={form.email} onChange={e => set('email', e.target.value)} className="px-3 py-2 text-sm" />
          <input placeholder="Phone" value={form.phone} onChange={e => set('phone', e.target.value)} className="px-3 py-2 text-sm" />
          <input placeholder="Country" value={form.country} onChange={e => set('country', e.target.value)} className="px-3 py-2 text-sm" />
          <input type="number" min="0" max="100" placeholder="Risk score" value={form.risk_score} onChange={e => set('risk_score', e.target.value)} className="px-3 py-2 text-sm" />
        </div>
        <label className="flex items-center gap-2 text-sm text-text-muted">
          <input type="checkbox" checked={form.is_flagged} onChange={e => set('is_flagged', e.target.checked)} className="w-4 h-4" />
          Flag this user
        </label>
        <button disabled={isSaving} className="w-full py-2.5 rounded-lg text-xs font-orbitron tracking-wider disabled:opacity-50" style={{ background:'rgba(0,212,255,0.14)', color:'#00D4FF', border:'1px solid rgba(0,212,255,0.3)' }}>
          {isSaving ? 'SAVING...' : 'CREATE USER'}
        </button>
      </form>
    </div>
  )
}

export default function UsersPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const { data, isLoading } = useQuery({
    queryKey: ['users', page],
    queryFn: () => api.get(`/users?page=${page}&limit=20`).then(r => r.data),
    keepPreviousData: true,
  })
  const createUser = useMutation({
    mutationFn: payload => api.post('/users', payload),
    onSuccess: () => { setOpen(false); qc.invalidateQueries({ queryKey:['users'] }) },
  })
  const users = data?.data||[], total = data?.total||0, pages = Math.ceil(total/20)

  return (
    <div className="p-6 space-y-4">
      {open && <UserDialog onClose={() => setOpen(false)} onSave={payload => createUser.mutate(payload)} isSaving={createUser.isPending} error={createUser.error?.response?.data?.message || createUser.error?.message} />}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-orbitron text-xl font-bold text-text-primary tracking-wider">USER PROFILES</h1>
          <p className="text-xs font-mono text-text-muted mt-0.5">Risk and activity monitoring · {total} total</p>
        </div>
        <button onClick={() => setOpen(true)} className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-orbitron tracking-wider transition-all hover:opacity-80" style={{ background:'rgba(0,212,255,0.12)', color:'#00D4FF', border:'1px solid rgba(0,212,255,0.3)' }}>
          <Plus size={14}/> Add User
        </button>
      </div>
      <div className="card-cyber overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ background:'var(--bg-elevated)', borderBottom:'1px solid var(--border-glow)' }}>
                {['User','Email','Country','Risk Score','Flagged Txns','Total Txns','Last Activity','Action'].map(h=>(
                  <th key={h} className="px-4 py-3 text-left text-xs font-orbitron uppercase tracking-widest text-text-muted whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? Array(8).fill(0).map((_,i)=>(
                <tr key={i} className="border-b" style={{ borderColor:'var(--border-glow)' }}>
                  {Array(8).fill(0).map((_,j)=><td key={j} className="px-4 py-3"><div className="h-4 rounded animate-pulse" style={{ background:'var(--bg-elevated)', width:`${50+Math.random()*50}%` }}/></td>)}
                </tr>
              )) : users.map(u => {
                const riskScore = Number(u.risk_score) || 0
                const rc = getRiskColor(riskScore)
                return (
                  <tr key={u.id} className="border-b table-row-cyber" style={{ borderColor:'var(--border-glow)' }} onClick={()=>navigate(`/users/${u.id}`)}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
                          style={{ background:`${rc}12`, color:rc, border:`2px solid ${rc}35` }}>
                          {getInitials(u.full_name)}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-text-primary">{u.full_name}</div>
                          {u.is_flagged&&<span className="badge badge-high text-xs">Flagged</span>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-text-muted font-mono truncate max-w-40">{u.email}</td>
                    <td className="px-4 py-3 text-sm text-text-muted whitespace-nowrap">{getFlagEmoji(u.country)} {u.country}</td>
                    <td className="px-4 py-3 w-40">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background:'var(--bg-elevated)', minWidth:60 }}>
                          <div className="h-full rounded-full" style={{ width:`${Math.min(100,riskScore)}%`, background:rc, boxShadow:`0 0 5px ${rc}50` }}/>
                        </div>
                        <span className="text-xs font-mono w-8" style={{ color:rc }}>{riskScore.toFixed(0)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-sm font-bold" style={{ color:u.flagged_transactions>0?'#FF6B2B':'#00FF94' }}>{u.flagged_transactions||0}</td>
                    <td className="px-4 py-3 font-mono text-sm text-text-muted">{u.total_transactions||0}</td>
                    <td className="px-4 py-3 text-xs text-text-muted font-mono whitespace-nowrap">{formatRelative(u.last_activity)}</td>
                    <td className="px-4 py-3">
                      <button onClick={e=>{e.stopPropagation();navigate(`/users/${u.id}`)}} className="flex items-center gap-1 text-xs px-2 py-1 rounded transition-all hover:opacity-80"
                        style={{ background:'rgba(0,212,255,0.1)', color:'#00D4FF', border:'1px solid rgba(0,212,255,0.2)' }}>
                        <ExternalLink size={11}/> View
                      </button>
                    </td>
                  </tr>
                )
              })}
              {!isLoading&&!users.length&&<tr><td colSpan={8} className="px-4 py-16 text-center text-text-muted text-sm">No users found.</td></tr>}
            </tbody>
          </table>
        </div>
        {pages>1&&(
          <div className="flex items-center justify-between px-4 py-3 border-t" style={{ borderColor:'var(--border-glow)' }}>
            <span className="text-xs text-text-muted font-mono">Page {page} of {pages}</span>
            <div className="flex gap-2">
              <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className="p-1.5 rounded hover:bg-bg-elevated disabled:opacity-30 text-text-muted"><ChevronLeft size={15}/></button>
              <button onClick={()=>setPage(p=>Math.min(pages,p+1))} disabled={page>=pages} className="p-1.5 rounded hover:bg-bg-elevated disabled:opacity-30 text-text-muted"><ChevronRight size={15}/></button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
