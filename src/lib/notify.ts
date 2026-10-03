import { getState, update, type State } from './store'
import { addDays, hmToMin, nowMinutes, todayStr, diffDays } from './dates'
import { estimate } from './cycle'
import { nextHairWash, waterToday } from './store'

export type NotifSupport = 'unsupported' | 'needs-install' | 'ready'

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const isStandalone = () =>
  (window.matchMedia?.('(display-mode: standalone)').matches ?? false) || (navigator as any).standalone === true

export function notifSupport(): NotifSupport {
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return isIos() && !isStandalone() ? 'needs-install' : 'unsupported'
  if (isIos() && !isStandalone()) return 'needs-install'
  return 'ready'
}
export const permission = () => ('Notification' in window ? Notification.permission : 'denied')

export async function askPermission(): Promise<NotificationPermission> {
  if (!('Notification' in window)) return 'denied'
  return Notification.requestPermission()
}

export async function showNotification(title: string, body: string, tag: string) {
  if (permission() !== 'granted') return false
  try {
    const reg = await navigator.serviceWorker?.ready
    if (reg) await reg.showNotification(title, { body, tag, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png' })
    else new Notification(title, { body, tag })
    return true
  } catch {
    return false
  }
}

export interface DueItem { key: string; category: 'water' | 'period' | 'hair' | 'little' | 'custom'; title: string; body: string }

export function inQuietHours(n: State['notif'], now = new Date()) {
  const m = nowMinutes(now)
  const a = hmToMin(n.quietStart)
  const b = hmToMin(n.quietEnd)
  if (a === b) return false
  return a < b ? m >= a && m < b : m >= a || m < b
}

const GENERIC = { title: 'Anu', body: 'A little reminder for you 💜' }

export function computeDue(s: State, now = new Date()): DueItem[] {
  const n = s.notif
  if (n.pausedUntil && n.pausedUntil > now.getTime()) return []
  if (inQuietHours(n, now)) return []
  const today = todayStr()
  const mins = nowMinutes(now)
  const out: DueItem[] = []
  const gen = (category: DueItem['category'], key: string, title: string, body: string, detailed = true) =>
    out.push({ key, category, ...(n.showDetails && detailed ? { title, body } : GENERIC) })

  if (n.on.water) {
    const start = hmToMin(n.waterStart)
    const end = hmToMin(n.waterEnd)
    if (mins >= start && mins <= end && waterToday(s) < s.water.goal) {
      const slot = Math.floor((mins - start) / n.waterEveryMin)
      const last = Math.max(0, ...s.water.logs.filter(l => l.date === today).map(l => l.at))
      const recentlyDrank = now.getTime() - last < n.waterEveryMin * 60000 * 0.5
      if (!recentlyDrank) gen('water', `water-${today}-${slot}`, 'Time for water', 'A sip break would feel good 💧')
    }
  }
  if (n.on.hair) {
    const next = nextHairWash(s)
    if (next && mins >= 9 * 60 && diffDays(today, next) <= s.hair.remindDaysBefore && diffDays(today, next) >= 0)
      gen('hair', `hair-${next}`, 'Hair-wash day', 'Your wash is planned for today.')
  }
  if (n.on.period) {
    const e = estimate(s.cycle.days, s.cycle.typicalCycle, s.cycle.typicalPeriod, today)
    if (e.nextStart && diffDays(today, e.nextStart) === 2 && mins >= 9 * 60)
      gen('period', `period-${e.nextStart}`, 'Heads up', 'Your period may be starting in a couple of days (estimate).', false)
  }
  for (const t of s.tasks) {
    if (t.done || !t.notify || !n.on[t.kind] || t.dueAt > now.getTime()) continue
    gen(t.kind, `task-${t.id}-${t.dueAt}`, t.title, t.note || 'Due now')
  }
  return out.filter(d => !n.fired[d.key])
}

export function markFired(keys: string[]) {
  if (!keys.length) return
  update(d => {
    const cutoff = Date.now() - 14 * 86400000
    for (const k of Object.keys(d.notif.fired)) if (d.notif.fired[k] < cutoff) delete d.notif.fired[k]
    for (const k of keys) d.notif.fired[k] = Date.now()
  })
}

/** Runs while the app is open. Returns items that were due so the UI can show an in-app banner too. */
export async function runDueCheck(): Promise<DueItem[]> {
  const due = computeDue(getState())
  for (const d of due) await showNotification(d.title, d.body, d.key)
  markFired(due.map(d => d.key))
  return due
}

export { addDays }
