import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Empty, Field, LineChart, Ring, Sheet, Signature, Tabs, toast } from '../components/ui'
import { cmToDisplay, displayToCm, displayToKg, kgToDisplay, nextHairWash, round1, uid, update, useAll, waterToday } from '../lib/store'
import { addDays, diffDays, fmtShort, relDay, todayStr } from '../lib/dates'
import { addWater } from './Home'

type Tab = 'water' | 'hair' | 'body' | 'journal'

export default function SelfCare() {
  const [tab, setTab] = useState<Tab>('water')
  return (
    <div className="page">
      <h1>Self-care</h1>
      <Tabs<Tab> value={tab} onChange={setTab} items={[['water', 'Water'], ['hair', 'Hair'], ['body', 'Body'], ['journal', 'Journal']]} />
      {tab === 'water' && <Water />}
      {tab === 'hair' && <Hair />}
      {tab === 'body' && <Body />}
      {tab === 'journal' && <Journal />}
      <Signature />
    </div>
  )
}

/* ---------------- Water ---------------- */
function Water() {
  const s = useAll()
  const today = todayStr()
  const total = waterToday(s)
  const [custom, setCustom] = useState('')
  const [edit, setEdit] = useState<{ id: string; ml: string } | null>(null)
  const entries = s.water.logs.filter(l => l.date === today).sort((a, b) => b.at - a.at)
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  const vals = week.map(d => waterToday(s, d))
  const max = Math.max(s.water.goal, ...vals, 1)
  const avg = Math.round(vals.reduce((a, b) => a + b, 0) / 7)
  return (
    <>
      <div className="card" style={{ textAlign: 'center' }}>
        <Ring pct={s.water.goal ? total / s.water.goal : 0} size={170}>
          <div style={{ fontFamily: 'var(--serif)', fontSize: 28 }}>{total}</div>
          <div className="soft small">of {s.water.goal} ml</div>
        </Ring>
        <div className="row wrap" style={{ justifyContent: 'center', marginTop: 14 }}>
          {s.water.quick.map(q => <button key={q} className="chip" onClick={() => addWater(q)}>+{q} ml</button>)}
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <input type="number" inputMode="numeric" min={1} max={3000} placeholder="Other amount (ml)" aria-label="Other amount in millilitres" value={custom} onChange={e => setCustom(e.target.value)} />
          <button className="btn soft" onClick={() => { const n = Math.round(+custom); if (!n || n < 1 || n > 3000) return toast('Enter 1 to 3000 ml'); addWater(n); setCustom('') }}>Add</button>
        </div>
      </div>

      <div className="card">
        <h3>Today's entries</h3>
        {entries.length ? entries.map(l => (
          <div className="list-item" key={l.id}>
            <div className="grow"><b>{l.ml} ml</b><div className="soft small">{new Date(l.at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</div></div>
            <button className="btn ghost sm" onClick={() => setEdit({ id: l.id, ml: String(l.ml) })}>Edit</button>
            <button className="btn danger sm" onClick={() => { update(d => { d.water.logs = d.water.logs.filter(x => x.id !== l.id) }); toast('Removed') }}>Remove</button>
          </div>
        )) : <Empty title="Nothing yet today">Tap a button above to log a drink.</Empty>}
      </div>

      <div className="card">
        <div className="row between"><h3>This week</h3><span className="soft small">avg {avg} ml</span></div>
        <div className="bars" style={{ marginTop: 12 }}>
          {week.map((d, i) => (
            <div key={d} className={vals[i] >= s.water.goal ? 'hit' : ''} title={`${vals[i]} ml`}>
              <i style={{ height: `${(vals[i] / max) * 80}px` }} />{new Date(d + 'T00:00').toLocaleDateString(undefined, { weekday: 'narrow' })}
            </div>
          ))}
        </div>
        <p className="soft small" style={{ marginTop: 8 }}>Darker bars reached your goal.</p>
      </div>

      <div className="card tint">
        <h3>Your settings</h3>
        <p className="soft small" style={{ margin: '4px 0 12px' }}>Set whatever target suits you. This app doesn't prescribe one.</p>
        <div className="row">
          <Field label="Daily target (ml)"><input type="number" min={250} max={6000} step={50} value={s.water.goal} onChange={e => update(d => { d.water.goal = Math.min(6000, Math.max(250, +e.target.value || 2000)) })} /></Field>
          <Field label="Serving size (ml)"><input type="number" min={50} max={1500} step={10} value={s.water.serving} onChange={e => update(d => { d.water.serving = Math.min(1500, Math.max(50, +e.target.value || 250)) })} /></Field>
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          {s.water.quick.map((q, i) => (
            <Field key={i} label={`Quick ${i + 1}`}><input type="number" min={25} max={2000} value={q} onChange={e => update(d => { d.water.quick[i] = Math.min(2000, Math.max(25, +e.target.value || q)) })} /></Field>
          ))}
        </div>
        <p className="small" style={{ marginTop: 12 }}><Link to="/reminders">Set water reminders →</Link></p>
      </div>

      {edit && (
        <Sheet title="Edit entry" onClose={() => setEdit(null)}>
          <div className="stack">
            <Field label="Amount (ml)"><input type="number" min={1} max={3000} value={edit.ml} onChange={e => setEdit({ ...edit, ml: e.target.value })} /></Field>
            <button className="btn" style={{ width: '100%' }} onClick={() => { const n = Math.round(+edit.ml); if (!n || n < 1 || n > 3000) return toast('Enter 1 to 3000 ml'); update(d => { const l = d.water.logs.find(x => x.id === edit.id); if (l) l.ml = n }); setEdit(null); toast('Updated') }}>Save</button>
          </div>
        </Sheet>
      )}
    </>
  )
}

/* ---------------- Hair + routines ---------------- */
function Hair() {
  const s = useAll()
  const today = todayStr()
  const next = nextHairWash(s)
  const last = [...s.hair.washes].sort((a, b) => b.date.localeCompare(a.date))[0]
  const [date, setDate] = useState(today)
  const [note, setNote] = useState('')
  const [resched, setResched] = useState(false)
  const [rd, setRd] = useState(next ?? today)
  const [newR, setNewR] = useState({ name: '', days: '7' })
  const addWash = () => {
    if (date > today) return toast("A wash can't be in the future")
    update(d => { d.hair.washes.push({ id: uid(), date, note }); d.hair.nextOverride = undefined })
    setNote(''); toast('Wash saved 🫧')
  }
  return (
    <>
      <div className="card">
        <h3>Next wash</h3>
        <p style={{ margin: '6px 0 4px', fontFamily: 'var(--serif)', fontSize: 26 }}>{next ? fmtShort(next) : 'Not set'}</p>
        <p className="soft">{next ? relDay(next) : 'Log your last wash to calculate it.'}{last ? ` · last washed ${fmtShort(last.date)}` : ''}</p>
        <div className="row wrap" style={{ marginTop: 12 }}>
          <button className="btn sm" onClick={() => { update(d => { d.hair.washes.push({ id: uid(), date: today, note: '' }); d.hair.nextOverride = undefined }); toast('Wash saved 🫧') }}>Washed today</button>
          <button className="btn soft sm" disabled={!next} onClick={() => next && update(d => { d.hair.nextOverride = addDays(next, 1) })}>Postpone 1 day</button>
          <button className="btn ghost sm" disabled={!next} onClick={() => { setRd(next ?? today); setResched(true) }}>Reschedule</button>
        </div>
      </div>

      <div className="card">
        <h3>Log a wash</h3>
        <div className="stack" style={{ marginTop: 10 }}>
          <Field label="Date"><input type="date" max={today} value={date} onChange={e => setDate(e.target.value)} /></Field>
          <Field label="Note (optional)"><input type="text" maxLength={120} value={note} onChange={e => setNote(e.target.value)} placeholder="Deep conditioning, new shampoo…" /></Field>
          <button className="btn" onClick={addWash}>Save wash</button>
        </div>
      </div>

      <div className="card tint">
        <h3>Preferences</h3>
        <div className="stack" style={{ marginTop: 10 }}>
          <div className="row">
            <Field label="Wash every (days)"><input type="number" min={1} max={30} value={s.hair.interval} onChange={e => update(d => { d.hair.interval = Math.min(30, Math.max(1, +e.target.value || 3)) })} /></Field>
            <Field label="Remind me"><select value={s.hair.remindDaysBefore} onChange={e => update(d => { d.hair.remindDaysBefore = +e.target.value })}><option value={0}>On the day</option><option value={1}>1 day before</option><option value={2}>2 days before</option></select></Field>
          </div>
          <Field label="Products"><input type="text" maxLength={160} value={s.hair.products} onChange={e => update(d => { d.hair.products = e.target.value })} placeholder="Shampoo, conditioner, oil…" /></Field>
          <Field label="Hair-care notes"><textarea maxLength={600} value={s.hair.notes} onChange={e => update(d => { d.hair.notes = e.target.value })} /></Field>
        </div>
        <p className="small" style={{ marginTop: 10 }}><Link to="/reminders">Turn hair reminders on →</Link></p>
      </div>

      <div className="card">
        <h3>Wash history</h3>
        {s.hair.washes.length ? [...s.hair.washes].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15).map(w => (
          <div className="list-item" key={w.id}>
            <div className="grow"><b>{fmtShort(w.date)}</b>{w.note && <div className="soft small">{w.note}</div>}</div>
            <button className="btn danger sm" onClick={() => update(d => { d.hair.washes = d.hair.washes.filter(x => x.id !== w.id) })}>Delete</button>
          </div>
        )) : <Empty title="No washes logged">Your history will appear here.</Empty>}
      </div>

      <div className="card">
        <h3>Other care routines</h3>
        <p className="soft small" style={{ margin: '4px 0 8px' }}>Face masks, nail care, anything you like to repeat.</p>
        {s.routines.map(r => {
          const due = r.lastDone ? addDays(r.lastDone, r.intervalDays) : undefined
          return (
            <div className="list-item" key={r.id}>
              <div className="grow"><b>{r.name}</b><div className="soft small">Every {r.intervalDays} days{due ? ` · next ${fmtShort(due)}${diffDays(today, due) < 0 ? ' (overdue)' : ''}` : ''}</div></div>
              <button className="btn soft sm" onClick={() => update(d => { const x = d.routines.find(y => y.id === r.id); if (x) x.lastDone = today })}>Done</button>
              <button className="btn danger sm" aria-label={`Delete ${r.name}`} onClick={() => update(d => { d.routines = d.routines.filter(y => y.id !== r.id) })}>✕</button>
            </div>
          )
        })}
        <div className="row" style={{ marginTop: 10 }}>
          <input type="text" aria-label="Routine name" placeholder="New routine" maxLength={40} value={newR.name} onChange={e => setNewR({ ...newR, name: e.target.value })} />
          <input type="number" aria-label="Every how many days" min={1} max={365} style={{ width: 80 }} value={newR.days} onChange={e => setNewR({ ...newR, days: e.target.value })} />
          <button className="btn soft" onClick={() => { const n = Math.round(+newR.days); if (!newR.name.trim() || !n || n < 1) return toast('Add a name and number of days'); update(d => { d.routines.push({ id: uid(), name: newR.name.trim(), intervalDays: n }) }); setNewR({ name: '', days: '7' }) }}>Add</button>
        </div>
      </div>

      {resched && (
        <Sheet title="Reschedule next wash" onClose={() => setResched(false)}>
          <div className="stack">
            <Field label="New date"><input type="date" min={today} value={rd} onChange={e => setRd(e.target.value)} /></Field>
            <button className="btn" style={{ width: '100%' }} onClick={() => { update(d => { d.hair.nextOverride = rd }); setResched(false); toast('Rescheduled') }}>Save</button>
          </div>
        </Sheet>
      )}
    </>
  )
}

/* ---------------- Body measurements ---------------- */
function Body() {
  const s = useAll()
  const lu = s.profile.lengthUnit, wu = s.profile.weightUnit
  const today = todayStr()
  const [typeId, setTypeId] = useState('weight')
  const [val, setVal] = useState('')
  const [date, setDate] = useState(today)
  const [custom, setCustom] = useState({ name: '', kind: 'length' as 'length' | 'weight' })
  const type = s.measurements.types.find(t => t.id === typeId) ?? s.measurements.types[0]
  const unit = type.kind === 'length' ? lu : wu
  const toDisp = (v: number) => round1(type.kind === 'length' ? cmToDisplay(v, lu) : kgToDisplay(v, wu))
  const entries = s.measurements.entries.filter(e => e.typeId === type.id).sort((a, b) => a.date.localeCompare(b.date))
  const add = () => {
    const n = parseFloat(val)
    if (!isFinite(n) || n <= 0 || n > 1000) return toast('Enter a valid number')
    if (date > today) return toast("Date can't be in the future")
    const metric = type.kind === 'length' ? displayToCm(n, lu) : displayToKg(n, wu)
    update(d => { d.measurements.entries.push({ id: uid(), typeId: type.id, value: metric, date }) })
    setVal(''); toast('Saved')
  }
  return (
    <>
      <div className="card blush"><p className="small">Optional and private. These numbers are just for you to look back on, and nothing here is a verdict.</p></div>
      <div className="card">
        <div className="row wrap">{s.measurements.types.map(t => <button key={t.id} className="chip" aria-pressed={t.id === type.id} onClick={() => setTypeId(t.id)}>{t.name}</button>)}</div>
        <div className="row" style={{ marginTop: 14 }}>
          <Field label={`${type.name} (${unit})`}><input type="number" inputMode="decimal" step="0.1" value={val} onChange={e => setVal(e.target.value)} /></Field>
          <Field label="Date"><input type="date" max={today} value={date} onChange={e => setDate(e.target.value)} /></Field>
        </div>
        <button className="btn" style={{ width: '100%', marginTop: 12 }} onClick={add}>Save entry</button>
      </div>
      <div className="card">
        <h3>{type.name} over time</h3>
        <div style={{ marginTop: 8 }}><LineChart points={entries.map(e => ({ x: fmtShort(e.date), y: toDisp(e.value) }))} unit={unit} /></div>
        {entries.length === 0 && <Empty title="No entries yet" />}
        {[...entries].reverse().slice(0, 10).map(e => (
          <div className="list-item" key={e.id}>
            <div className="grow"><b>{toDisp(e.value)} {unit}</b><div className="soft small">{fmtShort(e.date)}</div></div>
            <button className="btn danger sm" onClick={() => update(d => { d.measurements.entries = d.measurements.entries.filter(x => x.id !== e.id) })}>Delete</button>
          </div>
        ))}
      </div>
      <div className="card tint">
        <h3>Add your own measurement</h3>
        <div className="row" style={{ marginTop: 10 }}>
          <input type="text" aria-label="Measurement name" placeholder="e.g. Hips, Arm" maxLength={30} value={custom.name} onChange={e => setCustom({ ...custom, name: e.target.value })} />
          <select aria-label="Type" style={{ width: 110 }} value={custom.kind} onChange={e => setCustom({ ...custom, kind: e.target.value as 'length' | 'weight' })}><option value="length">Length</option><option value="weight">Weight</option></select>
          <button className="btn soft" onClick={() => { const name = custom.name.trim(); if (!name) return toast('Give it a name'); const id = uid(); update(d => { d.measurements.types.push({ id, name, kind: custom.kind }) }); setCustom({ name: '', kind: 'length' }); setTypeId(id) }}>Add</button>
        </div>
        {!type.builtin && <button className="btn danger sm" style={{ marginTop: 12 }} onClick={() => { if (!confirm(`Delete "${type.name}" and its entries?`)) return; update(d => { d.measurements.types = d.measurements.types.filter(t => t.id !== type.id); d.measurements.entries = d.measurements.entries.filter(e => e.typeId !== type.id) }); setTypeId('weight') }}>Delete “{type.name}”</button>}
      </div>
    </>
  )
}

/* ---------------- Journal ---------------- */
const MOODS = ['😞', '😕', '😐', '🙂', '😊']
const JSYM = ['Cramps', 'Headache', 'Fatigue', 'Bloating', 'Anxious', 'Calm', 'Cravings', 'Low appetite']
function Journal() {
  const s = useAll()
  const today = todayStr()
  const [date, setDate] = useState(today)
  const e = s.journal[date] ?? { symptoms: [], note: '' }
  const set = (fn: (j: typeof e) => void) => update(d => { const j = d.journal[date] ?? { symptoms: [], note: '' }; fn(j); const empty = j.mood === undefined && j.energy === undefined && j.sleep === undefined && !j.symptoms.length && !j.note.trim(); if (empty) delete d.journal[date]; else d.journal[date] = j })
  const recent = Object.keys(s.journal).sort().reverse().slice(0, 7)
  return (
    <>
      <div className="card">
        <div className="stack">
          <Field label="Day"><input type="date" max={today} value={date} onChange={ev => setDate(ev.target.value || today)} /></Field>
          <div><p className="soft small" style={{ marginBottom: 6 }}>Mood (optional)</p>
            <div className="row mood">{MOODS.map((m, i) => <button key={m} aria-label={`Mood ${i + 1} of 5`} aria-pressed={e.mood === i + 1} onClick={() => set(j => { j.mood = j.mood === i + 1 ? undefined : i + 1 })}>{m}</button>)}</div></div>
          <Field label={`Energy${e.energy ? `: ${e.energy} of 5` : ' (optional)'}`}>
            <input type="range" min={1} max={5} value={e.energy ?? 3} onChange={ev => set(j => { j.energy = +ev.target.value })} />
            {e.energy !== undefined && <button className="btn ghost sm" onClick={() => set(j => { j.energy = undefined })}>Clear</button>}
          </Field>
          <Field label="Sleep (hours, optional)"><input type="number" min={0} max={24} step={0.5} value={e.sleep ?? ''} onChange={ev => set(j => { j.sleep = ev.target.value === '' ? undefined : Math.min(24, Math.max(0, +ev.target.value)) })} /></Field>
          <div><p className="soft small" style={{ marginBottom: 6 }}>Symptoms (optional)</p>
            <div className="row wrap">{JSYM.map(x => <button key={x} className="chip" aria-pressed={e.symptoms.includes(x)} onClick={() => set(j => { j.symptoms = j.symptoms.includes(x) ? j.symptoms.filter(y => y !== x) : [...j.symptoms, x] })}>{x}</button>)}</div></div>
          <Field label="Notes (private)"><textarea maxLength={2000} value={e.note} onChange={ev => set(j => { j.note = ev.target.value })} placeholder="Anything on your mind…" /></Field>
          <p className="soft small">Saved automatically on this phone.</p>
        </div>
      </div>
      <div className="card">
        <h3>Recent days</h3>
        {recent.length ? recent.map(d => (
          <div className="list-item" key={d}>
            <button className="chip" onClick={() => setDate(d)}>{fmtShort(d)}</button>
            <div className="grow soft small">{[s.journal[d].mood ? MOODS[s.journal[d].mood! - 1] : '', s.journal[d].energy ? `energy ${s.journal[d].energy}/5` : '', s.journal[d].sleep !== undefined ? `${s.journal[d].sleep}h sleep` : ''].filter(Boolean).join(' · ') || s.journal[d].note.slice(0, 40)}</div>
            <button className="btn danger sm" aria-label={`Delete entry for ${d}`} onClick={() => update(x => { delete x.journal[d] })}>✕</button>
          </div>
        )) : <Empty title="Nothing written yet">Whatever you add stays private on this phone.</Empty>}
      </div>
    </>
  )
}
