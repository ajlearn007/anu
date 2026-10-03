import { useMemo, useState } from 'react'
import { Empty, Field, Sheet, Signature, toast } from '../components/ui'
import { update, useAll } from '../lib/store'
import { estimate, PHASE_COPY, type Flow } from '../lib/cycle'
import { addDays, diffDays, fmtMonth, fmtShort, parse, rangeDays, todayStr, toStr } from '../lib/dates'

const SYMPTOMS = ['Cramps', 'Headache', 'Mood changes', 'Fatigue', 'Bloating', 'Back pain', 'Tender breasts', 'Nausea']
const FLOWS: Flow[] = ['spotting', 'light', 'medium', 'heavy']

export default function Cycle() {
  const s = useAll()
  const today = todayStr()
  const now = new Date()
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [sel, setSel] = useState<string | null>(null)
  const [range, setRange] = useState(false)
  const [info, setInfo] = useState(false)
  const est = useMemo(() => estimate(s.cycle.days, s.cycle.typicalCycle, s.cycle.typicalPeriod, today), [s.cycle, today])

  const first = new Date(ym.y, ym.m, 1)
  const lead = (first.getDay() + 6) % 7 // Monday first
  const count = new Date(ym.y, ym.m + 1, 0).getDate()
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => toStr(new Date(ym.y, ym.m, i + 1)))]
  const shift = (n: number) => { const d = new Date(ym.y, ym.m + n, 1); setYm({ y: d.getFullYear(), m: d.getMonth() }) }

  return (
    <div className="page">
      <div className="head"><h1>Cycle</h1><button className="btn soft sm" onClick={() => setRange(true)}>Log a period</button></div>

      <div className="card">
        {est.cycleDay && est.cycleDay > 0 ? (
          <div className="stack">
            <h3>Cycle day {est.cycleDay}{est.phase ? ` · ${PHASE_COPY[est.phase].label}` : ''}</h3>
            {est.phase && <p className="soft">{PHASE_COPY[est.phase].blurb}</p>}
            {est.phaseNote && <p className="soft small">{est.phaseNote}</p>}
          </div>
        ) : <p className="soft">No cycle day yet. Tap a date below, or use Log a period.</p>}
        {est.nextStart && est.nextRange && (
          <div className="stack" style={{ marginTop: 12 }}>
            <p>Next period (estimate): <b>{fmtShort(est.nextRange[0])} – {fmtShort(est.nextRange[1])}</b></p>
            {est.fertile && <p>Possible fertile window (estimate): <b>{fmtShort(est.fertile[0])} – {fmtShort(est.fertile[1])}</b></p>}
          </div>
        )}
        <div className={`banner ${est.confidence === 'low' || est.confidence === 'none' ? 'warn' : ''}`} style={{ marginTop: 12 }}>
          <b>Confidence: {est.confidence === 'none' ? 'none yet' : est.confidence}.</b> {est.confidenceNote}
        </div>
      </div>

      <div className="card">
        <div className="row between" style={{ marginBottom: 8 }}>
          <button className="icon-btn" onClick={() => shift(-1)} aria-label="Previous month">‹</button>
          <h3>{fmtMonth(ym.y, ym.m)}</h3>
          <button className="icon-btn" onClick={() => shift(1)} aria-label="Next month">›</button>
        </div>
        <div className="cal" role="grid">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <div key={i} className="dow">{d}</div>)}
          {cells.map((d, i) => {
            if (!d) return <span key={i} />
            const log = s.cycle.days[d]
            const rec = !!log?.flow
            const pred = !rec && est.predictedPeriodDays.has(d)
            const fert = !rec && !pred && est.predictedFertileDays.has(d)
            const cls = [rec && 'rec', pred && 'pred', fert && 'fert', d === today && 'today', (log?.symptoms.length ?? 0) > 0 && 'sym'].filter(Boolean).join(' ')
            const label = `${parse(d).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}${rec ? ', period logged' : pred ? ', predicted period' : fert ? ', estimated fertile window' : ''}`
            return <button key={d} className={cls} aria-label={label} onClick={() => setSel(d)}>{parse(d).getDate()}</button>
          })}
        </div>
        <div className="row wrap small soft" style={{ marginTop: 12, gap: 14 }}>
          <span><i className="dot" style={{ background: 'var(--rose-600)' }} />Logged</span>
          <span><i className="dot" style={{ border: '1.5px dashed var(--rose-600)' }} />Predicted period</span>
          <span><i className="dot" style={{ border: '1.5px dashed var(--lav-400)', background: 'var(--lav-100)' }} />Estimated fertile window</span>
        </div>
      </div>

      <div className="card">
        <h3>Your cycles</h3>
        {est.periods.length ? [...est.periods].reverse().map((p, idx, arr) => {
          const len = idx < arr.length - 1 ? diffDays(arr[idx + 1].start, p.start) : null
          return (
            <div className="list-item" key={p.start}>
              <div className="grow"><b>{fmtShort(p.start)} – {fmtShort(p.end)}</b><div className="soft small">{diffDays(p.start, p.end) + 1} days{len ? ` · cycle of ${len} days` : ''}</div></div>
              <button className="btn ghost sm" onClick={() => setSel(p.start)}>Edit</button>
            </div>
          )
        }) : <Empty title="No periods logged yet">Everything here is based on what you record.</Empty>}
      </div>

      <div className="card tint">
        <h3>Your typical cycle</h3>
        <p className="soft small" style={{ margin: '4px 0 12px' }}>Used until enough real cycles are logged.</p>
        <div className="row">
          <Field label="Cycle length (days)"><input type="number" min={20} max={45} value={s.cycle.typicalCycle} onChange={e => update(d => { d.cycle.typicalCycle = Math.min(45, Math.max(20, +e.target.value || 28)) })} /></Field>
          <Field label="Period length (days)"><input type="number" min={2} max={10} value={s.cycle.typicalPeriod} onChange={e => update(d => { d.cycle.typicalPeriod = Math.min(10, Math.max(2, +e.target.value || 5)) })} /></Field>
        </div>
      </div>

      <div className="card blush">
        <p className="small"><b>Please note.</b> These dates are estimates, not facts. Ovulation and fertile-window predictions can be inaccurate, even when cycles are regular. This tracker is not a reliable way to avoid pregnancy and no day is guaranteed safe. If you want to avoid pregnancy, use condoms or another reliable method of contraception. This app does not diagnose or treat any condition. If something feels unusual, talk with a doctor. <button className="btn ghost sm" onClick={() => setInfo(true)}>How estimates work</button></p>
      </div>
      <Signature />

      {sel && <DaySheet date={sel} onClose={() => setSel(null)} />}
      {range && <RangeSheet onClose={() => setRange(false)} />}
      {info && (
        <Sheet title="How estimates work" onClose={() => setInfo(false)}>
          <div className="stack soft">
            <p>Cycle length is averaged from your last six recorded cycles. With fewer than three, it blends in your typical length.</p>
            <p>Ovulation is estimated about 14 days before the next expected period. The fertile window is that day, the 5 days before it and the day after.</p>
            <p>When your cycles vary, the next-period estimate widens into a range. Bodies are not clocks, so please treat every date here as a guide.</p>
          </div>
        </Sheet>
      )}
    </div>
  )
}

function DaySheet({ date, onClose }: { date: string; onClose: () => void }) {
  const log = useAll().cycle.days[date]
  const set = (fn: (l: { flow?: Flow; symptoms: string[] }) => void) =>
    update(d => { const l = d.cycle.days[date] ?? { symptoms: [] }; fn(l); if (!l.flow && !l.symptoms.length) delete d.cycle.days[date]; else d.cycle.days[date] = l })
  return (
    <Sheet title={parse(date).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })} onClose={onClose}>
      <div className="stack">
        <p className="soft small">Period flow</p>
        <div className="row wrap">
          {FLOWS.map(f => <button key={f} className="chip" aria-pressed={log?.flow === f} onClick={() => set(l => { l.flow = l.flow === f ? undefined : f })}>{f[0].toUpperCase() + f.slice(1)}</button>)}
          {log?.flow && <button className="chip" onClick={() => set(l => { l.flow = undefined })}>Not a period day</button>}
        </div>
        <p className="soft small" style={{ marginTop: 14 }}>Symptoms (optional)</p>
        <div className="row wrap">
          {SYMPTOMS.map(x => <button key={x} className="chip" aria-pressed={!!log?.symptoms.includes(x)} onClick={() => set(l => { l.symptoms = l.symptoms.includes(x) ? l.symptoms.filter(y => y !== x) : [...l.symptoms, x] })}>{x}</button>)}
        </div>
        <button className="btn" style={{ marginTop: 14, width: '100%' }} onClick={() => { toast('Saved'); onClose() }}>Done</button>
      </div>
    </Sheet>
  )
}

function RangeSheet({ onClose }: { onClose: () => void }) {
  const today = todayStr()
  const typical = useAll().cycle.typicalPeriod
  const [start, setStart] = useState(today)
  const [end, setEnd] = useState('')
  const [flow, setFlow] = useState<Flow>('medium')
  const [err, setErr] = useState('')
  const save = () => {
    const e = end || start
    if (!start) return setErr('Choose the first day of bleeding.')
    if (start > today) return setErr('The first day cannot be in the future.')
    if (e < start) return setErr('The last day must be on or after the first day.')
    if (e > today) return setErr('The last day cannot be in the future. Leave it empty if bleeding is still ongoing.')
    if (diffDays(start, e) > 14) return setErr('That is longer than 15 days. Please check the dates.')
    update(d => { for (const day of rangeDays(start, e)) d.cycle.days[day] = { flow: d.cycle.days[day]?.flow ?? flow, symptoms: d.cycle.days[day]?.symptoms ?? [] } })
    toast('Period saved'); onClose()
  }
  return (
    <Sheet title="Log a period" onClose={onClose}>
      <div className="stack">
        <Field label="First day of bleeding"><input type="date" max={today} value={start} onChange={e => { setStart(e.target.value); setErr('') }} /></Field>
        <Field label="Last day (leave empty if ongoing)"><input type="date" max={today} value={end} onChange={e => { setEnd(e.target.value); setErr('') }} /></Field>
        <div className="row wrap">{FLOWS.map(f => <button key={f} className="chip" aria-pressed={flow === f} onClick={() => setFlow(f)}>{f[0].toUpperCase() + f.slice(1)}</button>)}</div>
        <p className="soft small">Typical length is {typical} days. You can fix any day later by tapping it on the calendar.</p>
        {err && <div className="err" role="alert">{err}</div>}
        <button className="btn" style={{ width: '100%' }} onClick={save}>Save period</button>
      </div>
    </Sheet>
  )
}
