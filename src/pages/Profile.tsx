import { useRef, useState } from 'react'
import { Field, Sheet, Signature, Toggle, toast } from '../components/ui'
import { defaultState, getState, replaceAll, resetAll, update, useAll } from '../lib/store'
import { addDays, rangeDays, todayStr } from '../lib/dates'
import { uid } from '../lib/store'

function resizePhoto(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const S = 256, c = document.createElement('canvas'); c.width = c.height = S
      const ctx = c.getContext('2d')!
      const m = Math.min(img.width, img.height)
      ctx.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, S, S)
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.82))
    }
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad image')) }
    img.src = url
  })
}

async function exportData() {
  const file = new File([JSON.stringify(getState(), null, 2)], `anu-backup-${todayStr()}.json`, { type: 'application/json' })
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Anu backup' }); return } catch (e) { if ((e as Error).name === 'AbortError') return }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a'); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

function loadSample() {
  const t = todayStr()
  const s = defaultState()
  for (const st of [-70, -42, -14]) for (const d of rangeDays(addDays(t, st), addDays(t, st + 4))) s.cycle.days[d] = { flow: 'medium', symptoms: [] }
  s.profile.name = 'Sample'; s.profile.seenWelcome = true
  s.tasks.push({ id: uid(), kind: 'little', title: 'Buy her flowers 💐', note: 'Sample', dueAt: Date.now() + 86400000, recur: 'none', notify: true, owner: 'him', done: false })
  replaceAll(s)
}

export default function Profile() {
  const s = useAll()
  const fileRef = useRef<HTMLInputElement>(null)
  const photoRef = useRef<HTMLInputElement>(null)
  const [about, setAbout] = useState(false)
  const [del, setDel] = useState(false)
  const [conf, setConf] = useState('')

  const onImport = async (f?: File) => {
    if (!f) return
    try {
      const j = JSON.parse(await f.text())
      if (j?.v !== 1 || typeof j.cycle !== 'object' || typeof j.water !== 'object') throw new Error()
      if (!confirm('Replace everything in the app with this backup?')) return
      replaceAll(j); toast('Backup restored')
    } catch { toast("That file isn't an Anu backup") }
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div className="page">
      <h1>Profile</h1>
      <div className="card">
        <div className="row">
          {s.profile.photo ? <img className="avatar lg" src={s.profile.photo} alt="Your photo" /> : <span className="avatar lg">{(s.profile.name || 'A')[0].toUpperCase()}</span>}
          <div className="grow stack">
            <Field label="Your name"><input type="text" maxLength={40} value={s.profile.name} onChange={e => update(d => { d.profile.name = e.target.value })} placeholder="What should we call you?" /></Field>
            <div className="row">
              <button className="btn soft sm" onClick={() => photoRef.current?.click()}>Change photo</button>
              {s.profile.photo && <button className="btn ghost sm" onClick={() => update(d => { d.profile.photo = undefined })}>Remove</button>}
            </div>
            <input ref={photoRef} type="file" accept="image/*" hidden onChange={async e => { const f = e.target.files?.[0]; if (!f) return; try { const p = await resizePhoto(f); update(d => { d.profile.photo = p }) } catch { toast("Couldn't read that image") } e.target.value = '' }} />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="row between"><div><b>Dark mode</b><div className="soft small">Easier on the eyes at night.</div></div><Toggle label="Dark mode" checked={s.profile.theme === 'dark'} onChange={v => update(d => { d.profile.theme = v ? 'dark' : 'light' })} /></div>
        <div className="row" style={{ marginTop: 14 }}>
          <Field label="Length"><select value={s.profile.lengthUnit} onChange={e => update(d => { d.profile.lengthUnit = e.target.value as 'cm' | 'in' })}><option value="cm">Centimetres</option><option value="in">Inches</option></select></Field>
          <Field label="Weight"><select value={s.profile.weightUnit} onChange={e => update(d => { d.profile.weightUnit = e.target.value as 'kg' | 'lb' })}><option value="kg">Kilograms</option><option value="lb">Pounds</option></select></Field>
        </div>
      </div>

      <div className="card">
        <h3>Your data</h3>
        <p className="soft small" style={{ margin: '6px 0 12px' }}>Everything is stored only on this phone, in this app. Nothing is uploaded, shared or tracked. Because there's no server, a backup is the only way to keep your data if you change phones or clear Safari data. Making one now and then is a good habit.</p>
        <div className="row wrap">
          <button className="btn soft" onClick={exportData}>Export backup</button>
          <button className="btn ghost" onClick={() => fileRef.current?.click()}>Restore backup</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={e => onImport(e.target.files?.[0])} />
        </div>
        <button className="btn danger" style={{ marginTop: 12 }} onClick={() => setDel(true)}>Delete all my data</button>
        {import.meta.env.DEV && <button className="btn ghost sm" style={{ marginTop: 12 }} onClick={() => { if (confirm('DEV ONLY: replace with sample data?')) loadSample() }}>Load sample data (dev only)</button>}
      </div>

      <div className="card tint">
        <h3>Add to your Home Screen</h3>
        <p className="soft small" style={{ marginTop: 6 }}>In Safari, tap the Share button, choose Add to Home Screen, then open Anu from your Home Screen. This is also required for notifications on iPhone.</p>
      </div>

      <button className="btn ghost" style={{ width: '100%' }} onClick={() => setAbout(true)}>About Anu</button>
      <Signature />

      {about && (
        <Sheet title="About" onClose={() => setAbout(false)}>
          <div className="stack">
            <p>A private companion for your cycle, water, self-care and the little things in between.</p>
            <p className="soft small">Health information here is for your own awareness. Cycle and fertility estimates can be inaccurate, are not a reliable method of contraception, and are not medical advice. If you want to avoid pregnancy, use condoms or another reliable method. Please talk with a doctor about anything that worries you.</p>
            <Signature />
          </div>
        </Sheet>
      )}
      {del && (
        <Sheet title="Delete everything?" onClose={() => { setDel(false); setConf('') }}>
          <div className="stack">
            <p className="soft">This permanently erases all entries from this phone. Export a backup first if you might want them back.</p>
            <Field label='Type "delete" to confirm'><input type="text" value={conf} onChange={e => setConf(e.target.value)} autoCapitalize="none" /></Field>
            <button className="btn danger" disabled={conf.trim().toLowerCase() !== 'delete'} onClick={() => { resetAll(); setDel(false); setConf(''); toast('All data deleted') }}>Delete all data</button>
          </div>
        </Sheet>
      )}
    </div>
  )
}
