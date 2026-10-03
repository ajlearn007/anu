import { useEffect, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import { BottomNav, Sheet, Toaster, toast } from './components/ui'
import { getSaveError, requestPersistentStorage, update, useStore } from './lib/store'
import { runDueCheck } from './lib/notify'
import Home from './pages/Home'
import Cycle from './pages/Cycle'
import SelfCare from './pages/SelfCare'
import Reminders from './pages/Reminders'
import Profile from './pages/Profile'

export default function App() {
  const theme = useStore(s => s.profile.theme)
  const seen = useStore(s => s.profile.seenWelcome)
  const [online, setOnline] = useState(navigator.onLine)

  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  useEffect(() => { requestPersistentStorage() }, [])
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false)
    window.addEventListener('online', on); window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])
  // Reminder check while the app is open (a web app without a server can't wake itself up when closed).
  useEffect(() => {
    const check = () => runDueCheck().then(d => d.length && toast(d[0].body)).catch(() => {})
    check()
    const id = window.setInterval(check, 30000)
    const vis = () => document.visibilityState === 'visible' && check()
    document.addEventListener('visibilitychange', vis)
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', vis) }
  }, [])

  const err = getSaveError()
  return (
    <div className="app">
      {!online && <div className="banner warn" style={{ marginBottom: 12 }}>You're offline. Everything still works and is saved on this phone.</div>}
      {err && <div className="banner warn" role="alert" style={{ marginBottom: 12 }}>{err}</div>}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/cycle" element={<Cycle />} />
        <Route path="/self-care" element={<SelfCare />} />
        <Route path="/reminders" element={<Reminders />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="*" element={<Home />} />
      </Routes>
      <BottomNav />
      <Toaster />
      {!seen && (
        <Sheet title="Welcome 💜" onClose={() => update(d => { d.profile.seenWelcome = true })}>
          <div className="stack">
            <p>This is your private space. Everything you enter stays on this phone. Nothing is sent to a server.</p>
            <p className="soft small">To get the best experience on iPhone, open this page in Safari, tap Share, then Add to Home Screen.</p>
            <button className="btn" onClick={() => update(d => { d.profile.seenWelcome = true })}>Let's begin</button>
          </div>
        </Sheet>
      )}
    </div>
  )
}
