import { useEffect, useState, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'

// ---------- toast ----------
let toastFn: (m: string) => void = () => {}
export const toast = (m: string) => toastFn(m)
export function Toaster() {
  const [msg, setMsg] = useState('')
  useEffect(() => {
    let t: number
    toastFn = m => { setMsg(m); window.clearTimeout(t); t = window.setTimeout(() => setMsg(''), 2600) }
    return () => window.clearTimeout(t)
  }, [])
  return msg ? <div className="toast" role="status">{msg}</div> : null
}

// ---------- layout bits ----------
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <div className="grab" />
        <div className="row between" style={{ marginBottom: 14 }}>
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}
export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="empty"><b>{title}</b>{children}</div>
)
export const Toggle = ({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) => (
  <span className="toggle"><input type="checkbox" role="switch" aria-label={label} checked={checked} onChange={e => onChange(e.target.checked)} /><i /></span>
)
export const Signature = () => <div className="signature">MADE WITH LOVE, ANU ❤️</div>

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{error && <div className="err" role="alert">{error}</div>}</label>
}
export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: [T, string][] }) {
  return (
    <div className="tabs" role="tablist">
      {items.map(([k, l]) => <button key={k} role="tab" aria-selected={value === k} onClick={() => onChange(k)}>{l}</button>)}
    </div>
  )
}

// ---------- rings ----------
function arc(r: number, pct: number, color: string, w: number, size: number) {
  const c = 2 * Math.PI * r
  const p = Math.max(0, Math.min(1, pct))
  return (
    <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--lav-100)" strokeWidth={w} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} style={{ transition: 'stroke-dasharray .6s ease' }} />
    </g>
  )
}
/** Two concentric rings: outer = cycle progress, inner = water progress. */
export function DualRing({ outer, inner, children, outerLabel, innerLabel }: { outer: number; inner: number; children: ReactNode; outerLabel: string; innerLabel: string }) {
  const s = 236
  return (
    <div className="ring-wrap" role="img" aria-label={`${outerLabel}. ${innerLabel}.`}>
      <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
        {arc(108, outer, 'var(--lav-600)', 14, s)}
        {arc(86, inner, 'var(--rose-600)', 14, s)}
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  )
}
export function Ring({ pct, size = 150, children }: { pct: number; size?: number; children?: ReactNode }) {
  return (
    <div style={{ position: 'relative', width: size, height: size, margin: '0 auto' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>{arc(size / 2 - 12, pct, 'var(--lav-600)', 14, size)}</svg>
      <div className="ring-center" style={{ padding: 20 }}>{children}</div>
    </div>
  )
}

// ---------- line chart ----------
export function LineChart({ points, unit }: { points: { x: string; y: number }[]; unit: string }) {
  if (points.length < 2) return <p className="soft small">Add at least two entries to see a chart.</p>
  const W = 320, H = 130, P = 22
  const ys = points.map(p => p.y)
  const min = Math.min(...ys), max = Math.max(...ys)
  const span = max - min || 1
  const X = (i: number) => P + (i * (W - P * 2)) / (points.length - 1)
  const Y = (v: number) => H - P - ((v - min) / span) * (H - P * 2)
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${X(i)},${Y(p.y)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Chart from ${points[0].y} to ${points[points.length - 1].y} ${unit}`}>
      <path d={d} fill="none" stroke="var(--lav-600)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p, i) => <circle key={i} cx={X(i)} cy={Y(p.y)} r="4" fill="var(--rose-600)" />)}
      <text x={P} y={H - 4} fontSize="10" fill="var(--soft)">{points[0].x}</text>
      <text x={W - P} y={H - 4} fontSize="10" fill="var(--soft)" textAnchor="end">{points[points.length - 1].x}</text>
      <text x={W - P} y={12} fontSize="10" fill="var(--soft)" textAnchor="end">{Math.round(max * 10) / 10} {unit}</text>
    </svg>
  )
}

// ---------- nav ----------
const I = (p: ReactNode) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{p}</svg>
const tabs = [
  { to: '/', label: 'Home', icon: I(<><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /></>) },
  { to: '/cycle', label: 'Cycle', icon: I(<><circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 010 16" fill="currentColor" opacity=".25" /></>) },
  { to: '/self-care', label: 'Self-care', icon: I(<path d="M12 21s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 11c0 5.5-7 10-7 10z" />) },
  { to: '/reminders', label: 'Reminders', icon: I(<><path d="M6 17V11a6 6 0 1112 0v6l1.5 2h-15z" /><path d="M10 21h4" /></>) },
  { to: '/profile', label: 'Profile', icon: I(<><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>) }
]
export function BottomNav() {
  return (
    <nav className="nav" aria-label="Main">
      <div className="nav-inner">
        {tabs.map(t => (
          <NavLink key={t.to} to={t.to} end={t.to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
            {t.icon}{t.label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
