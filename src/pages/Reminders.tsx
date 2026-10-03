import { useState } from 'react'
import { Empty, Field, Sheet, Signature, Tabs, Toggle, toast } from '../components/ui'
import { advanceTask, uid, update, useAll, type Recur, type Task } from '../lib/store'
import { fromLocalInput, toLocalInput } from '../lib/dates'
import { askPermission, notifSupport, permission, showNotification } from '../lib/notify'

type Tab = 'little' | 'custom' | 'alerts'
const PRESETS = [
  { title: 'Take her for a manicure 💅', note: 'Book it, then take her. Bonus points for not checking your phone.' },
  { title: 'Plan a date night 🍷', note: 'Somewhere she has been wanting to try.' },
  { title: "Bring her favourite snack 🍫", note: 'A small surprise on an ordinary day.' },
  { title: 'Buy her flowers 💐', note: 'No occasion needed.' },
  { title: 'Plan a surprise 🎁', note: 'Something she would not expect.' },
  { title: 'Birthday or anniversary 🎂', note: 'Set it once and let it repeat every year.' }
]
const RECUR: [Recur, string][] = [['none', 'Does not repeat'], ['daily', 'Every day'], ['weekly', 'Every week'], ['monthly', 'Every month'], ['yearly', 'Every year']]

export default function Reminders() {
  const [tab, setTab] = useState<Tab>('little')
  return (
    <div className="page">
      <h1>Reminders</h1>
      <Tabs<Tab> value={tab} onChange={setTab} items={[['little', 'Little Things'], ['custom', 'Mine'], ['alerts', 'Alerts']]} />
      {tab !== 'alerts' && <TaskList kind={tab} />}
      {tab === 'alerts' && <Alerts />}
      <Signature />
    </div>
  )
}

function TaskList({ kind }: { kind: 'little' | 'custom' }) {
  const tasks = useAll().tasks.filter(t => t.kind === kind)
  const [editing, setEditing] = useState<Partial<Task> | null>(null)
  const open = tasks.filter(t => !t.done).sort((a, b) => a.dueAt - b.dueAt)
  const done = tasks.filter(t => t.done).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0)).slice(0, 8)
  const blank = (p?: { title: string; note: string }): Partial<Task> => {
    const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(18, 0, 0, 0)
    return { kind, title: p?.title ?? '', note: p?.note ?? '', dueAt: d.getTime(), recur: 'none', notify: true, owner: kind === 'little' ? 'him' : 'her' }
  }
  return (
    <>
      {kind === 'little' && (
        <div className="card blush">
          <h3>Little Things for Her</h3>
          <p className="soft small" style={{ margin: '4px 0 10px' }}>Sweet ideas, never obligations. Tap one to schedule it.</p>
          <div className="row wrap">{PRESETS.map(p => <button key={p.title} className="chip" onClick={() => setEditing(blank(p))}>{p.title}</button>)}</div>
        </div>
      )}
      <button className="btn" style={{ width: '100%' }} onClick={() => setEditing(blank())}>＋ New {kind === 'little' ? 'little thing' : 'reminder'}</button>
      <div className="card">
        {open.length ? open.map(t => {
          const overdue = t.dueAt < Date.now()
          return (
            <div className="list-item" key={t.id} style={{ alignItems: 'flex-start' }}>
              <button className="check" aria-label={`Complete ${t.title}`} onClick={() => { update(d => { const i = d.tasks.findIndex(x => x.id === t.id); d.tasks[i] = advanceTask(d.tasks[i]) }); toast(t.recur === 'none' ? 'Done ✓' : 'Done. Scheduled for next time ✓') }} />
              <div className="grow">
                <b>{t.title}</b>
                {t.note && <div className="soft small">{t.note}</div>}
                <div className="small soft">{new Date(t.dueAt).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}{t.recur !== 'none' ? ` · repeats ${t.recur}` : ''}{!t.notify ? ' · no alert' : ''}</div>
                <div className="row wrap" style={{ marginTop: 8 }}>
                  {overdue && <span className="badge late">Missed</span>}
                  <button className="btn ghost sm" onClick={() => setEditing(overdue ? { ...t, dueAt: Date.now() + 86400000 } : t)}>{overdue ? 'Reschedule' : 'Edit'}</button>
                  <button className="btn danger sm" onClick={() => { if (confirm('Delete this reminder?')) update(d => { d.tasks = d.tasks.filter(x => x.id !== t.id) }) }}>Delete</button>
                </div>
              </div>
            </div>
          )
        }) : <Empty title={kind === 'little' ? 'No little things planned' : 'No reminders yet'}>{kind === 'little' ? 'Pick an idea above.' : 'Add anything you want to remember.'}</Empty>}
      </div>
      {done.length > 0 && (
        <div className="card tint">
          <h3>Done</h3>
          {done.map(t => <div className="list-item" key={t.id}><div className="grow soft">✓ {t.title}</div><button className="btn ghost sm" onClick={() => update(d => { const x = d.tasks.find(y => y.id === t.id); if (x) { x.done = false; x.dueAt = Date.now() + 3600000 } })}>Undo</button></div>)}
        </div>
      )}
      {editing && <TaskSheet task={editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function TaskSheet({ task, onClose }: { task: Partial<Task>; onClose: () => void }) {
  const [t, setT] = useState(task)
  const [err, setErr] = useState('')
  const save = () => {
    if (!t.title?.trim()) return setErr('Give it a title.')
    if (!t.dueAt || isNaN(t.dueAt)) return setErr('Choose a valid date and time.')
    update(d => {
      if (t.id) { const i = d.tasks.findIndex(x => x.id === t.id); if (i >= 0) d.tasks[i] = { ...d.tasks[i], ...(t as Task), title: t.title!.trim(), done: false } }
      else d.tasks.push({ id: uid(), kind: t.kind!, title: t.title!.trim(), note: (t.note ?? '').trim(), dueAt: t.dueAt!, recur: t.recur ?? 'none', notify: t.notify ?? true, owner: t.owner ?? 'her', done: false })
    })
    toast('Saved'); onClose()
  }
  return (
    <Sheet title={t.id ? 'Edit reminder' : 'New reminder'} onClose={onClose}>
      <div className="stack">
        <Field label="Title"><input type="text" maxLength={80} value={t.title ?? ''} onChange={e => { setT({ ...t, title: e.target.value }); setErr('') }} /></Field>
        <Field label="A sweet note (optional)"><textarea maxLength={300} value={t.note ?? ''} onChange={e => setT({ ...t, note: e.target.value })} /></Field>
        <Field label="When"><input type="datetime-local" value={t.dueAt ? toLocalInput(t.dueAt) : ''} onChange={e => { setT({ ...t, dueAt: fromLocalInput(e.target.value) }); setErr('') }} /></Field>
        <Field label="Repeat"><select value={t.recur ?? 'none'} onChange={e => setT({ ...t, recur: e.target.value as Recur })}>{RECUR.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        <div className="row between"><span>Send an alert</span><Toggle label="Send an alert" checked={t.notify ?? true} onChange={v => setT({ ...t, notify: v })} /></div>
        {err && <div className="err" role="alert">{err}</div>}
        <button className="btn" style={{ width: '100%' }} onClick={save}>Save</button>
      </div>
    </Sheet>
  )
}

function Alerts() {
  const n = useAll().notif
  const [, force] = useState(0)
  const support = notifSupport()
  const perm = permission()
  const set = (fn: (d: typeof n) => void) => update(d => fn(d.notif))
  const pauseFor = (hrs: number) => set(d => { d.pausedUntil = Date.now() + hrs * 3600000 })
  const paused = n.pausedUntil && n.pausedUntil > Date.now()
  const rows: [keyof typeof n.on, string, string][] = [
    ['water', 'Water reminders', 'Gentle nudges through your day, skipped once you reach your goal.'],
    ['period', 'Period heads-up', 'Two days before your estimated start. Always shown generically.'],
    ['hair', 'Hair-wash reminders', 'On the day or before, as you chose.'],
    ['little', 'Little Things', 'For tasks with alerts on.'],
    ['custom', 'My reminders', 'For your own tasks with alerts on.']
  ]
  return (
    <>
      <div className="card">
        <h3>Allow notifications</h3>
        {support === 'needs-install' && <p className="banner warn" style={{ margin: '10px 0' }}>On iPhone, notifications only work after you add this app to your Home Screen: open it in Safari, tap Share, then Add to Home Screen. Then open it from the Home Screen and come back here.</p>}
        {support === 'unsupported' && <p className="banner warn" style={{ margin: '10px 0' }}>This browser doesn't support notifications. Reminders will still show inside the app.</p>}
        <p className="soft small" style={{ margin: '8px 0 12px' }}>Notifications let the app tell you when something is due. We'll ask your phone for permission only when you tap the button.</p>
        {perm === 'granted' ? <p>✓ Notifications are allowed.</p> : perm === 'denied' ? <p className="soft">Notifications are blocked. Re-enable them in your phone's Settings for this app.</p> :
          <button className="btn" disabled={support !== 'ready'} onClick={async () => { const r = await askPermission(); force(x => x + 1); toast(r === 'granted' ? 'Notifications on' : 'Not allowed') }}>Allow notifications</button>}
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn soft sm" disabled={perm !== 'granted'} onClick={async () => toast((await showNotification('Anu', 'Test: this is how reminders will look 💜', 'test-' + Date.now())) ? 'Test sent' : 'Could not send')}>Send a test</button>
        </div>
      </div>

      <div className="banner">
        <b>Good to know.</b> This version keeps everything on your phone, with no server. Reminders are delivered while the app is open or was just used. When the app has been fully closed for a while, iPhone can't wake it, so a reminder may appear the next time you open it. Real background push needs a server (see the README).
      </div>

      <div className="card">
        {rows.map(([k, l, d]) => (
          <div className="list-item" key={k}>
            <div className="grow"><b>{l}</b><div className="soft small">{d}</div></div>
            <Toggle label={l} checked={n.on[k]} onChange={v => set(x => { x.on[k] = v })} />
          </div>
        ))}
      </div>

      <div className="card">
        <h3>Water schedule</h3>
        <div className="row" style={{ marginTop: 10 }}>
          <Field label="From"><input type="time" value={n.waterStart} onChange={e => set(x => { x.waterStart = e.target.value || '09:00' })} /></Field>
          <Field label="Until"><input type="time" value={n.waterEnd} onChange={e => set(x => { x.waterEnd = e.target.value || '21:00' })} /></Field>
        </div>
        <Field label="How often"><select value={n.waterEveryMin} onChange={e => set(x => { x.waterEveryMin = +e.target.value })}>{[60, 90, 120, 180, 240].map(m => <option key={m} value={m}>Every {m / 60 >= 1 && m % 60 === 0 ? `${m / 60} hour${m > 60 ? 's' : ''}` : `${m} min`}</option>)}</select></Field>
      </div>

      <div className="card">
        <h3>Quiet hours</h3>
        <p className="soft small" style={{ margin: '4px 0 10px' }}>No reminders in this window.</p>
        <div className="row">
          <Field label="From"><input type="time" value={n.quietStart} onChange={e => set(x => { x.quietStart = e.target.value || '22:00' })} /></Field>
          <Field label="Until"><input type="time" value={n.quietEnd} onChange={e => set(x => { x.quietEnd = e.target.value || '07:00' })} /></Field>
        </div>
      </div>

      <div className="card">
        <div className="row between">
          <div className="grow"><b>Show details on lock screen</b><div className="soft small">Off by default. Notifications say "A little reminder for you" so nothing private shows.</div></div>
          <Toggle label="Show details on lock screen" checked={n.showDetails} onChange={v => set(x => { x.showDetails = v })} />
        </div>
      </div>

      <div className="card tint">
        <h3>Pause</h3>
        <p className="soft small" style={{ margin: '4px 0 10px' }}>{paused ? `Paused until ${new Date(n.pausedUntil!).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}` : 'Take a break from all reminders.'}</p>
        <div className="row wrap">
          <button className="chip" onClick={() => pauseFor(1)}>1 hour</button>
          <button className="chip" onClick={() => pauseFor(3)}>3 hours</button>
          <button className="chip" onClick={() => pauseFor(24)}>1 day</button>
          {paused && <button className="chip on" onClick={() => set(x => { x.pausedUntil = undefined })}>Resume</button>}
        </div>
      </div>
    </>
  )
}
