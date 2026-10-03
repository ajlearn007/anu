import { addDays, diffDays, rangeDays } from './dates'

export type Flow = 'spotting' | 'light' | 'medium' | 'heavy'
export interface DayLog {
  flow?: Flow
  symptoms: string[]
}
export interface PeriodSpan {
  start: string
  end: string
}
export type Phase = 'menstrual' | 'follicular' | 'ovulation' | 'luteal'
export type Confidence = 'none' | 'low' | 'medium' | 'high'

export interface CycleEstimate {
  periods: PeriodSpan[]
  lengths: number[]
  avgCycle: number
  avgPeriod: number
  confidence: Confidence
  confidenceNote: string
  lastStart?: string
  cycleDay?: number
  phase?: Phase
  phaseNote?: string
  /** possibly late: today is beyond the expected range */
  late?: boolean
  nextStart?: string
  nextRange?: [string, string]
  ovulation?: string
  fertile?: [string, string]
  predictedPeriodDays: Set<string>
  predictedFertileDays: Set<string>
}

/** Group bleeding days into periods. A gap of 1 missed day is tolerated. */
export function derivePeriods(days: Record<string, DayLog>): PeriodSpan[] {
  const dates = Object.keys(days)
    .filter(d => days[d].flow)
    .sort()
  const out: PeriodSpan[] = []
  for (const d of dates) {
    const last = out[out.length - 1]
    if (last && diffDays(last.end, d) <= 2) last.end = d
    else out.push({ start: d, end: d })
  }
  return out
}

const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length

export function estimate(
  days: Record<string, DayLog>,
  typicalCycle: number,
  typicalPeriod: number,
  today: string
): CycleEstimate {
  const periods = derivePeriods(days)
  const starts = periods.map(p => p.start)
  const lengths: number[] = []
  for (let i = 1; i < starts.length; i++) {
    const l = diffDays(starts[i - 1], starts[i])
    if (l >= 15 && l <= 60) lengths.push(l)
  }
  const recent = lengths.slice(-6)
  const avgCycle = recent.length >= 3 ? Math.round(mean(recent)) : recent.length > 0 ? Math.round((mean(recent) + typicalCycle) / 2) : typicalCycle
  const periodLens = periods.slice(-6).map(p => diffDays(p.start, p.end) + 1)
  const avgPeriod = periodLens.length ? Math.round(mean(periodLens)) : typicalPeriod
  const spread = recent.length >= 2 ? Math.max(...recent) - Math.min(...recent) : 0

  let confidence: Confidence = 'none'
  let confidenceNote = 'No periods logged yet. Estimates use your typical cycle length and are only a rough guide.'
  if (periods.length === 1) {
    confidence = 'low'
    confidenceNote = 'Only one period logged, so estimates lean on your typical cycle length. Expect a wide margin.'
  } else if (recent.length >= 1 && recent.length < 3) {
    confidence = 'low'
    confidenceNote = 'Not enough cycles logged yet to see a pattern. Estimates will sharpen after about three.'
  } else if (recent.length >= 3) {
    if (spread > 7) {
      confidence = 'low'
      confidenceNote = `Your cycles vary by ${spread} days, so these dates are a wide estimate rather than a firm date.`
    } else if (spread > 3) {
      confidence = 'medium'
      confidenceNote = `Your cycles vary by about ${spread} days, so estimates may be off by a few days.`
    } else {
      confidence = 'high'
      confidenceNote = 'Your cycles have been fairly consistent. Estimates can still be off, even when cycles are regular.'
    }
  }

  const margin = confidence === 'none' || periods.length <= 1 ? 4 : Math.max(2, Math.ceil(spread / 2))
  const est: CycleEstimate = {
    periods,
    lengths,
    avgCycle,
    avgPeriod,
    confidence,
    confidenceNote,
    predictedPeriodDays: new Set(),
    predictedFertileDays: new Set()
  }
  if (!periods.length) return est

  const lastStart = starts[starts.length - 1]
  est.lastStart = lastStart
  est.cycleDay = diffDays(lastStart, today) + 1

  const nextStart = addDays(lastStart, avgCycle)
  est.nextStart = nextStart
  est.nextRange = [addDays(nextStart, -margin), addDays(nextStart, margin)]
  est.ovulation = addDays(nextStart, -14)
  est.fertile = [addDays(est.ovulation, -5), addDays(est.ovulation, 1)]

  // Predicted days for the next two cycles (period), fertile for the next one.
  for (let c = 0; c < 2; c++) {
    const s = addDays(lastStart, avgCycle * (c + 1))
    if (diffDays(today, addDays(s, avgPeriod - 1)) >= 0 || c === 0)
      rangeDays(s, addDays(s, avgPeriod - 1)).forEach(d => est.predictedPeriodDays.add(d))
    const ov = addDays(s, -14)
    rangeDays(addDays(ov, -5), addDays(ov, 1)).forEach(d => est.predictedFertileDays.add(d))
  }

  const cd = est.cycleDay
  if (cd < 1) return est
  const ovDay = avgCycle - 14 + 1 // cycle day of ovulation (1-based)
  if (cd > avgCycle + margin) {
    est.late = true
    est.phaseNote = 'Your period is later than expected. Cycles can shift for many reasons.'
  } else if (cd <= avgPeriod) {
    est.phase = 'menstrual'
  } else if (cd < ovDay - 1) {
    est.phase = 'follicular'
  } else if (cd <= ovDay + 1) {
    est.phase = 'ovulation'
    est.phaseNote = 'Estimated only. Ovulation timing varies and this is not a reliable guide.'
  } else {
    est.phase = 'luteal'
  }
  return est
}

export const PHASE_COPY: Record<Phase, { label: string; blurb: string }> = {
  menstrual: { label: 'Menstrual phase', blurb: 'Rest and warmth are welcome right now.' },
  follicular: { label: 'Follicular phase', blurb: 'Energy often builds through this stretch.' },
  ovulation: { label: 'Estimated ovulation window', blurb: 'An estimate, and it can be off by days.' },
  luteal: { label: 'Luteal phase', blurb: 'A good time to be gentle with your schedule.' }
}
