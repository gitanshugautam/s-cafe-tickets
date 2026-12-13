import { BRAND } from './config'
export const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
export const parseDate = (s) => new Date(s + 'T00:00:00')
export function fmtDate(s) {
  const d = parseDate(s)
  return {
    day: d.toLocaleDateString('en-IN', { day: 'numeric' }),
    mon: d.toLocaleDateString('en-IN', { month: 'short' }),
    wd: d.toLocaleDateString('en-IN', { weekday: 'short' }),
    full: d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }),
  }
}
export function fmtTime(t) {
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
}
export const todayStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
// does this booking currently hold seats?
export const holdsSeat = (b) =>
  !b.deleted_at && (
  b.status === 'paid' ||
  (b.status === 'pending' && (!!b.proof_path || Date.now() - new Date(b.created_at).getTime() < BRAND.holdMinutes * 60000)))
const sum = (l) => l.reduce((a, b) => a + b.qty, 0)
export function showStats(show, bookings) {
  const mine = bookings.filter((b) => b.show_id === show.id && !b.deleted_at)
  const paid = mine.filter((b) => b.status === 'paid')
  const sold = sum(paid)
  const pending = sum(mine.filter((b) => b.status === 'pending' && holdsSeat(b)))
  return { sold, pending, left: Math.max(0, show.capacity - sold - pending), revenue: paid.reduce((a, b) => a + b.amount, 0) }
}
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export function genCode() {
  const a = new Uint32Array(8)
  crypto.getRandomValues(a)
  return 'NY' + Array.from(a, (n) => ALPHA[n % 32]).join('')
}
