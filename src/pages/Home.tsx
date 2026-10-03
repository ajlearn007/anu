import { Link } from 'react-router-dom'
import { DualRing, Empty, Signature, toast } from '../components/ui'
import { advanceTask, nextHairWash, uid, update, useAll, waterToday } from '../lib/store'
import { estimate, PHASE_COPY } from '../lib/cycle'
import { diffDays, fmtLong, fmtShort, relDay, todayStr } from '../lib/dates'

export function addWater(ml: number) {
  update(d => { d.water.logs.push({ id: uid(), ml, date: todayStr(), at: Date.now() }) })
  toast(`+${ml} ml 💧`)
}

export default function Home() {
  const s = useAll()
  const today = todayStr()
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const est = estimate(s.cycle.days, s.cycle.typicalCycle, s.cycle.typicalPeriod, today)
  const water = waterToday(s)
  const waterPct = s.water.goal ? water / s.water.goal : 0
  const hair = nextHairWash(s)
  const upcoming = s.tasks.filter(t => !t.done).sort((a, b) => a.dueAt - b.dueAt).slice(0, 4)
  const nextTask = upcoming[0]
  const cyclePct = est.cycleDay && est.cycleDay > 0 ? Math.min(1, est.cycleDay / est.avgCycle) : 0

  const logPeriodToday = () => {
    update(d => { d.cycle.days[today] = { flow: d.cycle.days[today]?.flow ?? 'medium', symptoms: d.cycle.days[today]?.symptoms ?? [] } })
    toast('Period day saved')
  }

  let centerTop = 'Welcome'
  let centerSub = 'Log a period to begin'
  if (est.late) { centerTop = `Day ${est.cycleDay}`; centerSub = 'Later than expected' }
  else if (est.phase && est.cycleDay) { centerTop = `Day ${est.cycleDay}`; centerSub = PHASE_COPY[est.phase].label }

  return (
    <div className="page">
      <div className="head">
        <div>
          <p className="soft">{fmtLong(today)}</p>
          <h1>{greet}{s.profile.name ? `, ${s.profile.name}` : ''}</h1>
        </div>
        <Link to="/profile" aria-label="Profile">
          {s.profile.photo ? <img className="avatar" src={s.profile.photo} alt="" /> : <span className="avatar">{(s.profile.name || 'A')[0].toUpperCase()}</span>}
        </Link>
      </div>

      <section className="hero" aria-label="Today">
        <DualRing outer={cyclePct} inner={waterPct} outerLabel={est.cycleDay ? `Cycle day ${est.cycleDay} of about ${est.avgCycle}` : 'No cycle data yet'} innerLabel={`${water} of ${s.water.goal} millilitres of water`}>
          <div className="big">{centerTop}</div>
          <div className="soft small">{centerSub}</div>
        </DualRing>
        <div className="legend">
          <span><i className="dot" style={{ background: 'var(--lav-600)' }} />Cycle</span>
          <span><i className="dot" style={{ background: 'var(--rose-600)' }} />Water {Math.round(waterPct * 100)}%</span>
        </div>
        {est.phase && <p className="soft" style={{ marginTop: 12 }}>{PHASE_COPY[est.phase].blurb}</p>}
      </section>

      <div className="row wrap" role="group" aria-label="Quick actions">
        <button className="btn blush grow" onClick={logPeriodToday}>🌸 Log period</button>
        <button className="btn soft grow" onClick={() => addWater(s.water.serving)}>💧 +{s.water.serving} ml</button>
        <button className="btn soft grow" disabled={!nextTask} onClick={() => nextTask && (update(d => { const i = d.tasks.findIndex(t => t.id === nextTask.id); d.tasks[i] = advanceTask(d.tasks[i]) }), toast('Done ✓'))}>✓ Next task</button>
      </div>

      <div className="card">
        <div className="row between"><h3>Your next period</h3><Link to="/cycle" className="small">Open cycle</Link></div>
        {est.nextStart && est.nextRange ? (
          <div className="stack" style={{ marginTop: 8 }}>
            <p><b>{fmtShort(est.nextRange[0])} – {fmtShort(est.nextRange[1])}</b> <span className="soft">(estimate, {relDay(est.nextStart)} at the middle)</span></p>
            <p className="soft small">{est.confidenceNote}</p>
          </div>
        ) : <Empty title="Nothing to estimate yet">Log the first day of your last period in the Cycle tab.</Empty>}
      </div>

      <div className="card">
        <div className="row between"><h3>Hydration</h3><Link to="/self-care" className="small">Details</Link></div>
        <p className="soft" style={{ margin: '6px 0 12px' }}>{water} of {s.water.goal} ml today</p>
        <div className="row wrap">{s.water.quick.map(q => <button key={q} className="chip" onClick={() => addWater(q)}>+{q} ml</button>)}</div>
      </div>

      <div className="card tint">
        <h3>Hair wash</h3>
        <p className="soft" style={{ marginTop: 6 }}>{hair ? <>Next: <b style={{ color: 'var(--ink)' }}>{fmtShort(hair)}</b> ({relDay(hair)})</> : 'Log your last wash to get a reminder date.'}</p>
      </div>

      <div className="card">
        <div className="row between"><h3>Coming up</h3><Link to="/reminders" className="small">All</Link></div>
        {upcoming.length ? upcoming.map(t => {
          const overdue = t.dueAt < Date.now()
          return (
            <div className="list-item" key={t.id}>
              <button className="check" aria-label={`Complete ${t.title}`} onClick={() => { update(d => { const i = d.tasks.findIndex(x => x.id === t.id); d.tasks[i] = advanceTask(d.tasks[i]) }); toast('Done ✓') }} />
              <div className="grow"><b>{t.title}</b><div className="soft small">{new Date(t.dueAt).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</div></div>
              {overdue && <span className="badge late">Missed</span>}
            </div>
          )
        }) : <Empty title="All clear">Add something sweet in Reminders.</Empty>}
      </div>

      <p className="soft small" style={{ textAlign: 'center' }}>Cycle and fertility estimates can be wrong and are not a way to prevent pregnancy.</p>
      <Signature />
    </div>
  )
}
