import React, { useEffect, useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  Shield, Zap, Globe, Brain, Lock, Eye, TrendingUp,
  ChevronRight, ArrowRight, Activity, AlertTriangle, CheckCircle, BarChart3
} from 'lucide-react'

// Animated counter hook
function useCounter(target, duration = 2000, start = false) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (!start) return
    let startTime = null
    const step = (timestamp) => {
      if (!startTime) startTime = timestamp
      const progress = Math.min((timestamp - startTime) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setCount(Math.floor(eased * target))
      if (progress < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [target, duration, start])
  return count
}

// Floating particle
function Particle({ style }) {
  return (
    <div className="absolute w-1 h-1 rounded-full opacity-40 animate-pulse-slow"
      style={{ background: 'var(--accent-cyan)', ...style }} />
  )
}

// Stat card
function StatCard({ value, label, suffix = '', color, startAnim }) {
  const count = useCounter(value, 1800, startAnim)
  return (
    <div className="text-center">
      <div className="text-4xl font-orbitron font-bold mb-1" style={{ color, textShadow: `0 0 20px ${color}60` }}>
        {count.toLocaleString()}{suffix}
      </div>
      <div className="text-xs text-text-muted uppercase tracking-widest">{label}</div>
    </div>
  )
}

// Feature card
function FeatureCard({ icon: Icon, title, desc, color, delay }) {
  return (
    <div className="card-cyber p-6 group transition-all duration-300 hover:-translate-y-1"
      style={{ animationDelay: `${delay}ms`, borderColor: `${color}20` }}>
      <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-all duration-300 group-hover:scale-110"
        style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
        <Icon size={22} style={{ color }} />
      </div>
      <h3 className="font-orbitron text-sm font-bold text-text-primary mb-2 tracking-wide">{title}</h3>
      <p className="text-sm text-text-muted leading-relaxed">{desc}</p>
    </div>
  )
}

// Fake live alert ticker item
function AlertTick({ type, country, amount, color }) {
  return (
    <div className="flex items-center gap-3 py-2.5 border-b" style={{ borderColor: 'var(--border-glow)' }}>
      <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-text-primary">{type}</span>
          <span className="text-xs text-text-muted">·</span>
          <span className="text-xs text-text-muted">{country}</span>
        </div>
      </div>
      <span className="text-xs font-mono font-bold" style={{ color }}>{amount}</span>
    </div>
  )
}

const FEATURES = [
  { icon: Brain, title: 'AI FRAUD SCORING', desc: 'Deterministic weighted model scores every transaction in real-time across 6 behavioral signals with sub-200ms inference.', color: '#00D4FF' },
  { icon: Globe, title: 'GEO ANOMALY DETECTION', desc: 'Haversine distance algorithm flags impossible travel and cross-border fraud patterns instantly on the global threat map.', color: '#00FF94' },
  { icon: Zap, title: 'VELOCITY ANALYSIS', desc: 'Detects transaction velocity spikes within 60-minute windows to catch card-testing attacks before they escalate.', color: '#FF6B2B' },
  { icon: Eye, title: 'DEVICE FINGERPRINTING', desc: 'Tracks device signatures across sessions. Untrusted device detection carries 0.20 weight in the fraud scoring engine.', color: '#00D4FF' },
  { icon: Activity, title: 'LIVE THREAT FEED', desc: 'Auto-refreshing feed polls the backend every 5 seconds so analysts see threats the moment they are flagged by AI.', color: '#FF2D55' },
  { icon: BarChart3, title: 'RISK PROFILING', desc: 'Every user accumulates a composite risk score. Behavioural drift triggers automatic flag escalation for investigation.', color: '#00FF94' },
]

const LIVE_ALERTS = [
  { type: 'AMOUNT SPIKE', country: 'Nigeria → Russia', amount: '$12,400', color: '#FF2D55' },
  { type: 'GEO ANOMALY', country: 'UK → UAE', amount: '$8,750', color: '#FF6B2B' },
  { type: 'DEVICE MISMATCH', country: 'United States', amount: '$3,299', color: '#FF6B2B' },
  { type: 'VELOCITY BREACH', country: 'Brazil', amount: '$580×7', color: '#FF2D55' },
  { type: 'APPROVED', country: 'Germany', amount: '$124', color: '#00FF94' },
  { type: 'APPROVED', country: 'Canada', amount: '$67', color: '#00FF94' },
  { type: 'PATTERN BREACH', country: 'India → Singapore', amount: '$15,000', color: '#FF2D55' },
]

export default function LandingPage() {
  const [statsVisible, setStatsVisible] = useState(false)
  const [scrollY, setScrollY] = useState(0)
  const statsRef = useRef(null)
  const [particles] = useState(() =>
    Array.from({ length: 20 }, (_, i) => ({
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      animationDelay: `${Math.random() * 3}s`,
      animationDuration: `${2 + Math.random() * 4}s`,
    }))
  )

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!statsRef.current) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setStatsVisible(true)
    }, { threshold: 0.3 })
    observer.observe(statsRef.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="min-h-screen bg-grid overflow-x-hidden" style={{ background: 'var(--bg-base)' }}>

      {/* ── NAVBAR ── */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 md:px-12 py-4 transition-all duration-300"
        style={{
          background: scrollY > 20 ? 'rgba(5,11,24,0.95)' : 'transparent',
          backdropFilter: scrollY > 20 ? 'blur(12px)' : 'none',
          borderBottom: scrollY > 20 ? '1px solid var(--border-glow)' : '1px solid transparent',
        }}>
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <Shield size={30} className="text-accent-cyan" style={{ filter: 'drop-shadow(0 0 8px #00D4FF)' }} />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-accent-green pulse-dot" />
          </div>
          <div>
            <span className="font-orbitron font-bold text-lg text-accent-cyan text-glow-cyan tracking-widest">FRAUD</span>
            <span className="font-orbitron font-bold text-lg text-text-primary tracking-widest">SENTINEL</span>
          </div>
        </div>

        {/* Nav links */}
        <div className="hidden md:flex items-center gap-8">
          {['Features', 'How It Works', 'Security'].map(item => (
            <a key={item} href={`#${item.toLowerCase().replace(/\s+/g, '-')}`}
              className="text-sm text-text-muted hover:text-text-primary transition-colors font-medium">
              {item}
            </a>
          ))}
        </div>

        {/* CTA buttons */}
        <div className="flex items-center gap-3">
          <Link to="/login"
            className="px-4 py-2 text-sm font-medium text-text-muted hover:text-text-primary transition-colors border border-transparent hover:border-border-glow rounded-lg">
            Sign In
          </Link>
          <Link to="/register"
            className="px-5 py-2 text-sm font-orbitron font-semibold rounded-lg tracking-wider transition-all duration-200 hover:scale-105"
            style={{
              background: 'linear-gradient(135deg, #00D4FF, #0099BB)',
              color: '#050B18',
              boxShadow: 'var(--glow-cyan)',
            }}>
            GET STARTED
          </Link>
        </div>
      </nav>

      {/* ── HERO SECTION ── */}
      <section className="relative min-h-screen flex items-center justify-center px-6 pt-24 pb-16 overflow-hidden">
        {/* Particles */}
        {particles.map((p, i) => <Particle key={i} style={p} />)}

        {/* Background radial glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full opacity-8"
            style={{ background: 'radial-gradient(circle, rgba(0,212,255,0.08) 0%, transparent 70%)' }} />
          <div className="absolute top-1/4 right-1/4 w-64 h-64 rounded-full opacity-5"
            style={{ background: 'radial-gradient(circle, rgba(255,107,43,0.15) 0%, transparent 70%)' }} />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Left — text */}
          <div className="space-y-8 animate-slide-up">
            {/* Status badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-mono"
              style={{ background: 'rgba(0,255,148,0.08)', border: '1px solid rgba(0,255,148,0.25)' }}>
              <span className="w-2 h-2 rounded-full bg-accent-green pulse-dot" />
              <span className="text-accent-green tracking-widest">SYSTEM OPERATIONAL — 99.97% UPTIME</span>
            </div>

            <div>
              <h1 className="font-orbitron font-black text-4xl md:text-5xl xl:text-6xl leading-tight text-text-primary mb-2">
                DETECT FRAUD
              </h1>
              <h1 className="font-orbitron font-black text-4xl md:text-5xl xl:text-6xl leading-tight text-accent-cyan text-glow-cyan mb-4">
                BEFORE IT STRIKES
              </h1>
              <p className="text-lg text-text-muted leading-relaxed max-w-xl">
                FraudSentinel is an AI-powered threat intelligence platform that scores transactions in real-time, maps global fraud patterns, and gives your team actionable intelligence — not noise.
              </p>
            </div>

            {/* Key stats inline */}
            <div className="flex flex-wrap gap-6">
              {[
                { v: '<200ms', label: 'Inference time' },
                { v: '94.3%', label: 'Detection rate' },
                { v: '6', label: 'AI signals' },
              ].map(s => (
                <div key={s.label} className="flex items-baseline gap-2">
                  <span className="font-mono font-bold text-xl text-accent-cyan">{s.v}</span>
                  <span className="text-xs text-text-muted uppercase tracking-widest">{s.label}</span>
                </div>
              ))}
            </div>

            {/* CTA buttons */}
            <div className="flex flex-wrap gap-4">
              <Link to="/register"
                className="group inline-flex items-center gap-2 px-7 py-3.5 rounded-xl font-orbitron font-bold text-sm tracking-wider transition-all duration-200 hover:scale-105 hover:-translate-y-0.5"
                style={{ background: 'linear-gradient(135deg, #00D4FF, #0099BB)', color: '#050B18', boxShadow: 'var(--glow-cyan)' }}>
                START FREE <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link to="/login"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl font-orbitron font-bold text-sm tracking-wider text-text-primary border transition-all duration-200 hover:bg-bg-elevated"
                style={{ borderColor: 'var(--border-glow)' }}>
                SIGN IN <ChevronRight size={16} />
              </Link>
            </div>


            <div className="">



            </div>
          </div>

          {/* Right — live dashboard preview card */}
          <div className="relative animate-float">
            {/* Glow behind card */}
            <div className="absolute inset-0 rounded-2xl" style={{ background: 'radial-gradient(ellipse at center, rgba(0,212,255,0.15) 0%, transparent 70%)', filter: 'blur(20px)' }} />

            <div className="relative card-cyber rounded-2xl overflow-hidden glow-cyan">
              {/* Card header */}
              <div className="flex items-center justify-between px-5 py-3 border-b" style={{ borderColor: 'var(--border-glow)', background: 'var(--bg-elevated)' }}>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-accent-red pulse-dot" />
                  <span className="font-orbitron text-xs tracking-widest text-text-primary">LIVE THREAT MONITOR</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full" style={{ background: '#FF2D55' }} />
                  <div className="w-2 h-2 rounded-full" style={{ background: '#FF6B2B' }} />
                  <div className="w-2 h-2 rounded-full" style={{ background: '#00FF94' }} />
                </div>
              </div>

              {/* Scan line */}
              <div className="relative overflow-hidden">
                <div className="scan-line" />

                {/* KPI mini row */}
                <div className="grid grid-cols-3 gap-px bg-border-glow">
                  {[
                    { label: 'TXNS TODAY', val: '1,247', color: '#00D4FF' },
                    { label: 'FRAUD', val: '187', color: '#FF6B2B' },
                    { label: 'BLOCKED', val: '94', color: '#FF2D55' },
                  ].map(k => (
                    <div key={k.label} className="p-3 text-center" style={{ background: 'var(--bg-surface)' }}>
                      <div className="font-mono font-bold text-lg" style={{ color: k.color }}>{k.val}</div>
                      <div className="text-xs text-text-muted font-mono">{k.label}</div>
                    </div>
                  ))}
                </div>

                {/* Alert list */}
                <div className="px-5 py-1" style={{ background: 'var(--bg-surface)' }}>
                  <div className="flex items-center gap-2 py-2">
                    <span className="font-orbitron text-xs tracking-widest text-text-muted">ALERT STREAM</span>
                    <div className="flex-1 h-px" style={{ background: 'var(--border-glow)' }} />
                  </div>
                  {LIVE_ALERTS.map((a, i) => <AlertTick key={i} {...a} />)}
                </div>

                {/* Mini bar chart */}
                <div className="px-5 py-4" style={{ background: 'var(--bg-elevated)' }}>
                  <div className="text-xs font-orbitron text-text-muted mb-3 tracking-widest">7-DAY FRAUD RATE</div>
                  <div className="flex items-end gap-1.5 h-14">
                    {[35, 52, 41, 68, 45, 73, 58].map((h, i) => (
                      <div key={i} className="flex-1 rounded-t transition-all" style={{
                        height: `${h}%`,
                        background: h > 60
                          ? 'linear-gradient(to top, #FF2D55, rgba(255,45,85,0.3))'
                          : 'linear-gradient(to top, #00D4FF, rgba(0,212,255,0.3))',
                      }} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── STATS BAND ── */}
      <section ref={statsRef} id="how-it-works" className="py-16 px-6 border-y" style={{ borderColor: 'var(--border-glow)', background: 'var(--bg-surface)' }}>
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          <StatCard value={500} suffix="+" label="Transactions Analyzed" color="#00D4FF" startAnim={statsVisible} />
          <StatCard value={15} suffix="%" label="Fraud Rate Detected" color="#FF6B2B" startAnim={statsVisible} />
          <StatCard value={50} suffix="" label="Risk Profiles Active" color="#00FF94" startAnim={statsVisible} />
          <StatCard value={99} suffix=".97%" label="System Uptime" color="#FF2D55" startAnim={statsVisible} />
        </div>
      </section>

      {/* ── FEATURES GRID ── */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-mono mb-4"
              style={{ background: 'rgba(0,212,255,0.08)', border: '1px solid var(--border-glow)' }}>
              <Zap size={12} className="text-accent-cyan" />
              <span className="text-accent-cyan tracking-widest">CORE CAPABILITIES</span>
            </div>
            <h2 className="font-orbitron font-bold text-3xl md:text-4xl text-text-primary mb-4">
              INTELLIGENCE AT <span className="text-accent-cyan text-glow-cyan">EVERY LAYER</span>
            </h2>
            <p className="text-text-muted max-w-2xl mx-auto">
              Every component of FraudSentinel is purpose-built for speed, accuracy, and analyst clarity — from the AI engine to the threat map to the audit trail.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {FEATURES.map((f, i) => <FeatureCard key={f.title} {...f} delay={i * 80} />)}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="security" className="py-24 px-6" style={{ background: 'var(--bg-surface)' }}>
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-orbitron font-bold text-3xl text-text-primary mb-4">
              HOW THE <span className="text-accent-orange text-glow-orange">AI ENGINE</span> WORKS
            </h2>
            <p className="text-text-muted">Six weighted signals. One decision. Under 200 milliseconds.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              { weight: '0.25', label: 'Amount Z-Score', desc: 'Deviation from user spending mean — catches sudden large purchases', color: '#00D4FF' },
              { weight: '0.20', label: 'Geo Distance (km)', desc: 'Haversine distance from last known location — detects impossible travel', color: '#00FF94' },
              { weight: '0.20', label: 'Device Flag', desc: 'Unrecognized device hash — card stolen by attacker on new device', color: '#FF6B2B' },
              { weight: '0.15', label: 'Velocity (1hr)', desc: 'Transaction count in 60 minutes — card-testing pattern detection', color: '#FF6B2B' },
              { weight: '0.10', label: 'Time Anomaly', desc: "Transaction at unusual hour based on user's historical patterns", color: '#00D4FF' },
              { weight: '0.10', label: 'Country Mismatch', desc: "Transaction country differs from user's registered country", color: '#FF2D55' },
            ].map(s => (
              <div key={s.label} className="flex items-start gap-4 p-4 rounded-xl"
                style={{ background: 'var(--bg-elevated)', border: `1px solid ${s.color}15` }}>
                <div className="flex-shrink-0 w-14 h-14 rounded-xl flex flex-col items-center justify-center"
                  style={{ background: `${s.color}12`, border: `1px solid ${s.color}30` }}>
                  <div className="font-mono font-bold text-xs" style={{ color: s.color }}>×{s.weight}</div>
                  <div className="text-xs text-text-muted font-mono">weight</div>
                </div>
                <div>
                  <div className="font-orbitron text-sm font-bold text-text-primary mb-1">{s.label}</div>
                  <div className="text-xs text-text-muted leading-relaxed">{s.desc}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Decision bands */}
          <div className="mt-12 p-6 card-cyber rounded-xl">
            <div className="font-orbitron text-sm font-bold text-text-primary mb-4 tracking-wider">OUTPUT → DECISION THRESHOLDS</div>
            <div className="grid grid-cols-3 gap-4">
              {[
                { range: '0.0 – 0.39', label: 'APPROVE', color: '#00FF94' },
                { range: '0.4 – 0.70', label: 'REVIEW', color: '#FF6B2B' },
                { range: '0.71 – 1.0', label: 'BLOCK', color: '#FF2D55' },
              ].map(d => (
                <div key={d.label} className="p-4 rounded-lg text-center" style={{ background: `${d.color}08`, border: `1px solid ${d.color}25` }}>
                  <div className="font-mono text-xs text-text-muted mb-2">{d.range}</div>
                  <div className="font-orbitron font-bold text-lg" style={{ color: d.color, textShadow: `0 0 12px ${d.color}60` }}>{d.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA SECTION ── */}
      <section className="py-28 px-6 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, rgba(0,212,255,0.06) 0%, transparent 65%)' }} />
        </div>
        <div className="relative z-10 max-w-3xl mx-auto text-center space-y-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl mb-2 animate-glow-pulse"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-glow)' }}>
            <Shield size={36} className="text-accent-cyan" style={{ filter: 'drop-shadow(0 0 10px #00D4FF)' }} />
          </div>
          <h2 className="font-orbitron font-black text-4xl md:text-5xl text-text-primary">
            READY TO <span className="text-accent-cyan text-glow-cyan">FORTIFY</span> YOUR PLATFORM?
          </h2>
          <p className="text-lg text-text-muted">
            Join the security analysts using FraudSentinel to stop fraud before it costs your business. Set up in minutes — no infrastructure required.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/register"
              className="group inline-flex items-center gap-2 px-8 py-4 rounded-xl font-orbitron font-bold text-sm tracking-wider transition-all duration-200 hover:scale-105 hover:-translate-y-1"
              style={{ background: 'linear-gradient(135deg, #00D4FF, #0099BB)', color: '#050B18', boxShadow: '0 0 30px rgba(0,212,255,0.4)' }}>
              CREATE FREE ACCOUNT <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link to="/login"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-xl font-orbitron font-bold text-sm tracking-wider text-text-primary border hover:bg-bg-elevated transition-all"
              style={{ borderColor: 'var(--border-glow)' }}>
              SIGN IN TO DASHBOARD
            </Link>
          </div>
          <div className="flex justify-center gap-8 text-xs text-text-muted">
            {[
              { icon: CheckCircle, text: 'No credit card required' },
              { icon: Lock, text: 'JWT-secured API' },
              { icon: Shield, text: 'Demo data pre-loaded' },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-1.5">
                <Icon size={13} className="text-accent-green" /> {text}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t px-6 py-10" style={{ borderColor: 'var(--border-glow)', background: 'var(--bg-surface)' }}>
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Shield size={20} className="text-accent-cyan" />
            <span className="font-orbitron text-sm font-bold text-text-muted">FRAUDSENTINEL</span>
          </div>
          <div className="text-xs text-text-muted font-mono text-center">
            AI Fraud Detection Platform · Built with React + Node.js + MySQL · Model v2.4.1
          </div>
          <div className="flex items-center gap-4 text-xs text-text-muted">
            <Link to="/login" className="hover:text-text-primary transition-colors">Sign In</Link>
            <Link to="/register" className="hover:text-accent-cyan transition-colors">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
