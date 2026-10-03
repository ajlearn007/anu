import { describe, it, expect } from 'vitest'
import { computeDue, inQuietHours } from './notify'
import { defaultState } from './store'

const at = (h: number, m = 0) => new Date(2026, 5, 10, h, m)

describe('reminder rules', () => {
  it('sends nothing when every category is off', () => {
    expect(computeDue(defaultState(), at(12))).toEqual([])
  })
  it('respects quiet hours that wrap past midnight', () => {
    const n = defaultState().notif
    expect(inQuietHours(n, at(23))).toBe(true)
    expect(inQuietHours(n, at(6))).toBe(true)
    expect(inQuietHours(n, at(12))).toBe(false)
  })
  it('fires water once per slot and uses generic text by default', () => {
    const s = defaultState(); s.notif.on.water = true
    const due = computeDue(s, at(12))
    expect(due).toHaveLength(1)
    expect(due[0].body).toBe('A little reminder for you 💜')
    s.notif.fired[due[0].key] = Date.now()
    expect(computeDue(s, at(12, 5))).toHaveLength(0)
  })
  it('stays silent when paused', () => {
    const s = defaultState(); s.notif.on.water = true; s.notif.pausedUntil = new Date(2026, 5, 10, 15).getTime()
    expect(computeDue(s, at(12))).toEqual([])
  })
  it('only fires tasks that are due and have alerts on', () => {
    const s = defaultState(); s.notif.on.little = true
    const base = { kind: 'little' as const, title: 'x', note: '', recur: 'none' as const, owner: 'him' as const, done: false }
    s.tasks.push({ ...base, id: 'a', dueAt: at(11).getTime(), notify: true }, { ...base, id: 'b', dueAt: at(11).getTime(), notify: false }, { ...base, id: 'c', dueAt: at(18).getTime(), notify: true })
    expect(computeDue(s, at(12)).map(d => d.key)).toEqual([`task-a-${at(11).getTime()}`])
  })
})
