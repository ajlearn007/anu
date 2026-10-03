import { describe, it, expect } from 'vitest'
import { derivePeriods, estimate, type DayLog } from './cycle'
import { addDays, rangeDays } from './dates'

const mk = (starts: string[], len = 5) => {
  const days: Record<string, DayLog> = {}
  for (const s of starts) for (const d of rangeDays(s, addDays(s, len - 1))) days[d] = { flow: 'medium', symptoms: [] }
  return days
}

describe('cycle engine', () => {
  it('groups consecutive bleeding days into periods', () => {
    const p = derivePeriods(mk(['2026-01-01', '2026-01-29']))
    expect(p).toEqual([
      { start: '2026-01-01', end: '2026-01-05' },
      { start: '2026-01-29', end: '2026-02-02' }
    ])
  })
  it('has no phase and no prediction without data', () => {
    const e = estimate({}, 28, 5, '2026-03-01')
    expect(e.confidence).toBe('none')
    expect(e.nextStart).toBeUndefined()
  })
  it('predicts using average of regular cycles with high confidence', () => {
    const e = estimate(mk(['2026-01-01', '2026-01-29', '2026-02-26', '2026-03-26']), 28, 5, '2026-04-02')
    expect(e.avgCycle).toBe(28)
    expect(e.nextStart).toBe('2026-04-23')
    expect(e.confidence).toBe('high')
    expect(e.cycleDay).toBe(8)
    expect(e.phase).toBe('follicular')
  })
  it('flags irregular cycles as low confidence', () => {
    const e = estimate(mk(['2026-01-01', '2026-01-25', '2026-03-03', '2026-03-28']), 28, 5, '2026-04-02')
    expect(e.confidence).toBe('low')
  })
  it('recalculates when a new period is added', () => {
    const before = estimate(mk(['2026-01-01']), 28, 5, '2026-01-10')
    const after = estimate(mk(['2026-01-01', '2026-02-01']), 28, 5, '2026-02-03')
    expect(after.lastStart).toBe('2026-02-01')
    expect(after.nextStart).not.toBe(before.nextStart)
  })
  it('marks period as late rather than inventing a phase', () => {
    const e = estimate(mk(['2026-01-01']), 28, 5, '2026-02-20')
    expect(e.late).toBe(true)
    expect(e.phase).toBeUndefined()
  })
})
