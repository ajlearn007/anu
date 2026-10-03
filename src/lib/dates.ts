// All dates are local calendar dates stored as 'YYYY-MM-DD' (no time-zone drift).
const pad = (n: number) => String(n).padStart(2, '0')

export const toStr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parse = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const todayStr = () => toStr(new Date())
export const addDays = (s: string, n: number) => {
  const d = parse(s)
  d.setDate(d.getDate() + n)
  return toStr(d)
}
const utc = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}
/** whole days from a to b (b - a) */
export const diffDays = (a: string, b: string) => Math.round((utc(b) - utc(a)) / 86400000)
export const rangeDays = (a: string, b: string) => {
  const out: string[] = []
  const n = diffDays(a, b)
  for (let i = 0; i <= n; i++) out.push(addDays(a, i))
  return out
}
export const fmtLong = (s: string) => parse(s).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })
export const fmtShort = (s: string) => parse(s).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
export const fmtMonth = (y: number, m: number) => new Date(y, m, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
export const nowMinutes = (d = new Date()) => d.getHours() * 60 + d.getMinutes()
export const hmToMin = (hm: string) => {
  const [h, m] = hm.split(':').map(Number)
  return h * 60 + m
}
export const relDay = (s: string) => {
  const n = diffDays(todayStr(), s)
  if (n === 0) return 'today'
  if (n === 1) return 'tomorrow'
  if (n === -1) return 'yesterday'
  return n > 0 ? `in ${n} days` : `${-n} days ago`
}
/** datetime-local value <-> ms */
export const toLocalInput = (ms: number) => {
  const d = new Date(ms)
  return `${toStr(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
export const fromLocalInput = (v: string) => new Date(v).getTime()
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
