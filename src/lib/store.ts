import { useSyncExternalStore } from 'react'
import type { DayLog } from './cycle'
import { addDays, todayStr, uid } from './dates'

export type Recur = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'
export interface Task {
  id: string
  kind: 'little' | 'custom'
  title: string
  note: string
  dueAt: number
  recur: Recur
  notify: boolean
  owner: 'her' | 'him'
  done: boolean
  doneAt?: number
}
export interface MeasureType { id: string; name: string; kind: 'length' | 'weight'; builtin?: boolean }
export interface Measurement { id: string; typeId: string; value: number; date: string } // metric: cm / kg
export interface JournalEntry { mood?: number; energy?: number; sleep?: number; symptoms: string[]; note: string }
export interface Routine { id: string; name: string; intervalDays: number; lastDone?: string }

export interface State {
  v: 1
  profile: { name: string; photo?: string; theme: 'light' | 'dark'; lengthUnit: 'cm' | 'in'; weightUnit: 'kg' | 'lb'; seenWelcome: boolean }
  cycle: { typicalCycle: number; typicalPeriod: number; days: Record<string, DayLog> }
  water: { goal: number; serving: number; quick: number[]; logs: { id: string; ml: number; date: string; at: number }[] }
  hair: { interval: number; remindDaysBefore: number; products: string; notes: string; nextOverride?: string; washes: { id: string; date: string; note: string }[] }
  routines: Routine[]
  tasks: Task[]
  measurements: { types: MeasureType[]; entries: Measurement[] }
  journal: Record<string, JournalEntry>
  notif: {
    on: { water: boolean; period: boolean; hair: boolean; little: boolean; custom: boolean }
    showDetails: boolean
    quietStart: string
    quietEnd: string
    waterStart: string
    waterEnd: string
    waterEveryMin: number
    pausedUntil?: number
    fired: Record<string, number>
  }
}

export const defaultState = (): State => ({
  v: 1,
  profile: { name: '', theme: 'light', lengthUnit: 'cm', weightUnit: 'kg', seenWelcome: false },
  cycle: { typicalCycle: 28, typicalPeriod: 5, days: {} },
  water: { goal: 2000, serving: 250, quick: [150, 250, 500], logs: [] },
  hair: { interval: 3, remindDaysBefore: 0, products: '', notes: '', washes: [] },
  routines: [],
  tasks: [],
  measurements: {
    types: [
      { id: 'height', name: 'Height', kind: 'length', builtin: true },
      { id: 'weight', name: 'Weight', kind: 'weight', builtin: true },
      { id: 'waist', name: 'Waist', kind: 'length', builtin: true }
    ],
    entries: []
  },
  journal: {},
  notif: {
    on: { water: false, period: false, hair: false, little: false, custom: false },
    showDetails: false,
    quietStart: '22:00',
    quietEnd: '07:00',
    waterStart: '09:00',
    waterEnd: '21:00',
    waterEveryMin: 120,
    fired: {}
  }
})

const KEY = 'anu:v1'

function merge(base: any, saved: any): any {
  if (saved === undefined || saved === null) return base
  if (Array.isArray(base) || typeof base !== 'object') return saved
  const out: any = { ...base }
  for (const k of Object.keys(saved)) out[k] = k in base && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && k !== 'days' && k !== 'journal' && k !== 'fired' ? merge(base[k], saved[k]) : saved[k]
  return out
}

function load(): State {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY)
    if (raw) return merge(defaultState(), JSON.parse(raw)) as State
  } catch (e) {
    console.error('Could not read saved data', e)
  }
  return defaultState()
}

let state: State = load()
let saveError: string | null = null
const listeners = new Set<() => void>()

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
    saveError = null
  } catch (e) {
    saveError = 'Could not save. Your device storage may be full. Export a backup from Profile.'
  }
}
function emit() {
  persist()
  listeners.forEach(l => l())
}

export function update(fn: (draft: State) => void) {
  const draft = structuredClone(state)
  fn(draft)
  state = draft
  emit()
}
export function replaceAll(next: State) {
  state = merge(defaultState(), next) as State
  emit()
}
export function resetAll() {
  state = defaultState()
  try { localStorage.removeItem(KEY) } catch { /* ignore */ }
  listeners.forEach(l => l())
}
export const getState = () => state
export const getSaveError = () => saveError

export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(
    cb => { listeners.add(cb); return () => { listeners.delete(cb) } },
    () => sel(state)
  )
}
export const useAll = () => useStore(s => s)

export async function requestPersistentStorage() {
  try { await navigator.storage?.persist?.() } catch { /* ignore */ }
}

// ---------- derived helpers ----------
export const waterToday = (s: State, date = todayStr()) =>
  s.water.logs.filter(l => l.date === date).reduce((a, l) => a + l.ml, 0)

export function nextHairWash(s: State): string | undefined {
  if (s.hair.nextOverride) return s.hair.nextOverride
  const last = [...s.hair.washes].sort((a, b) => b.date.localeCompare(a.date))[0]
  return last ? addDays(last.date, s.hair.interval) : undefined
}

export function advanceTask(t: Task): Task {
  if (t.recur === 'none') return { ...t, done: true, doneAt: Date.now() }
  const d = new Date(t.dueAt)
  const now = Date.now()
  do {
    if (t.recur === 'daily') d.setDate(d.getDate() + 1)
    else if (t.recur === 'weekly') d.setDate(d.getDate() + 7)
    else if (t.recur === 'monthly') d.setMonth(d.getMonth() + 1)
    else d.setFullYear(d.getFullYear() + 1)
  } while (d.getTime() < now)
  return { ...t, dueAt: d.getTime(), doneAt: Date.now() }
}

// ---------- units ----------
export const cmToDisplay = (cm: number, u: 'cm' | 'in') => (u === 'cm' ? cm : cm / 2.54)
export const displayToCm = (v: number, u: 'cm' | 'in') => (u === 'cm' ? v : v * 2.54)
export const kgToDisplay = (kg: number, u: 'kg' | 'lb') => (u === 'kg' ? kg : kg * 2.20462)
export const displayToKg = (v: number, u: 'kg' | 'lb') => (u === 'kg' ? v : v / 2.20462)
export const round1 = (n: number) => Math.round(n * 10) / 10

export { uid }
