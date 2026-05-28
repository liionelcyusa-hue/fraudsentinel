import { formatDistanceToNow, format } from 'date-fns'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export const cn = (...inputs) => twMerge(clsx(inputs))

export const formatCurrency = (amount, currency = 'USD') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: 2 }).format(amount)

export const formatNumber = n => new Intl.NumberFormat('en-US').format(n)

export const formatRelative = date => {
  if (!date) return '—'
  try { return formatDistanceToNow(new Date(date), { addSuffix: true }) } catch { return '—' }
}

export const formatDate = (date, fmt = 'MMM dd, yyyy HH:mm') => {
  if (!date) return '—'
  try { return format(new Date(date), fmt) } catch { return '—' }
}

export const getRiskColor = score => {
  if (score >= 75) return '#FF2D55'
  if (score >= 50) return '#FF6B2B'
  if (score >= 25) return '#00D4FF'
  return '#00FF94'
}

export const getRiskLabel = score => {
  if (score >= 75) return 'CRITICAL'
  if (score >= 50) return 'HIGH'
  if (score >= 25) return 'MEDIUM'
  return 'LOW'
}

export const getStatusBadgeClass = status => {
  const normalized = String(status || '').toLowerCase()
  return {
    approved: 'badge-approved',
    flagged: 'badge-flagged',
    blocked: 'badge-blocked',
    pending: 'badge-pending',
    critical: 'badge-critical',
    high: 'badge-high',
    medium: 'badge-medium',
    low: 'badge-low',
  }[normalized] || 'badge-pending'
}

export const getProbColor = prob => {
  if (prob >= 0.7) return '#FF2D55'
  if (prob >= 0.4) return '#FF6B2B'
  return '#00FF94'
}

export const getInitials = name =>
  name ? name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() : '??'

export const getFlagEmoji = country => {
  const flags = {
    'United States':'🇺🇸','United Kingdom':'🇬🇧','Germany':'🇩🇪','France':'🇫🇷',
    'Canada':'🇨🇦','Australia':'🇦🇺','Brazil':'🇧🇷','India':'🇮🇳','Japan':'🇯🇵',
    'South Africa':'🇿🇦','Nigeria':'🇳🇬','Mexico':'🇲🇽','Singapore':'🇸🇬','UAE':'🇦🇪',
    'Netherlands':'🇳🇱','Russia':'🇷🇺','China':'🇨🇳','Argentina':'🇦🇷','Kenya':'🇰🇪','Turkey':'🇹🇷',
  }
  return flags[country] || '🌍'
}

export const copyToClipboard = text => navigator.clipboard?.writeText(text).catch(() => {})
