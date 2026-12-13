// One API for the whole app. Without Supabase keys it runs in DEMO MODE (data stays in this browser).
import { createClient } from '@supabase/supabase-js'
import { BRAND } from './config'
import { genCode, holdsSeat } from './lib'

const SB_URL = import.meta.env.VITE_SUPABASE_URL
const SB_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
export const isDemo = !(SB_URL && SB_KEY)
const sb = isDemo ? null : createClient(SB_URL, SB_KEY)
const fail = (e) => { if (e) throw new Error(e.message || String(e)) }

/* ---------------- demo storage ---------------- */
const DK = 'nyt_demo_v3'
function seed() {
  const dates = ['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01']
  const shows = dates.map((d, i) => ({ id: i + 1, show_date: d, start_time: '19:00:00', singer: `Singer Name ${i + 1}`, price: 250, capacity: 30, active: true }))
  // test mode starts clean: every seat is empty
  const bookings = []
  return { seq: 100, shows, bookings, settings: { upi_id: 'demo@upi', upi_name: BRAND.name, phone: BRAND.phone } }
}
const dload = () => { try { const d = JSON.parse(localStorage.getItem(DK)); if (d) return d } catch {} const s = seed(); dsave(s); return s }
const dsave = (d) => localStorage.setItem(DK, JSON.stringify(d))
const takenDemo = (d, id) => d.bookings.filter((b) => b.show_id === id && holdsSeat(b)).reduce((a, b) => a + b.qty, 0)

/* ---------------- public ---------------- */
export async function listShows() {
  if (isDemo) { const d = dload(); return d.shows.filter((s) => s.active).sort((a, b) => a.show_date.localeCompare(b.show_date)).map((s) => ({ ...s, taken: takenDemo(d, s.id) })) }
  const { data, error } = await sb.from('shows_public').select('*').order('show_date'); fail(error); return data
}
export async function getSettings() {
  if (isDemo) return dload().settings
  const { data, error } = await sb.from('settings').select('*').eq('id', 1).maybeSingle(); fail(error); return data || {}
}
export async function createBooking({ show_id, name, phone, email, qty }) {
  if (isDemo) {
    const d = dload(); const s = d.shows.find((x) => x.id === Number(show_id))
    if (!s || !s.active) throw new Error('Show not available')
    const left = s.capacity - takenDemo(d, s.id)
    if (qty > left) throw new Error(left > 0 ? `Only ${left} seats left` : 'Sold out')
    const b = { id: ++d.seq, code: genCode(), show_id: s.id, name, phone, email, qty, amount: s.price * qty, status: 'pending', proof_path: null, checked_in: false, checked_in_at: null, created_at: new Date().toISOString() }
    d.bookings.push(b); dsave(d); return b
  }
  const { data, error } = await sb.rpc('create_booking', { p_show: Number(show_id), p_name: name, p_phone: phone, p_email: email || '', p_qty: qty }); fail(error); return data
}
export async function getBooking(code) {
  code = code.trim().toUpperCase()
  if (isDemo) { const d = dload(); const b = d.bookings.find((x) => x.code === code && !x.deleted_at); return b ? { booking: b, show: d.shows.find((s) => s.id === b.show_id) } : null }
  const { data, error } = await sb.rpc('get_booking', { p_code: code }); fail(error); return data
}
// Customer enters mobile number -> gets only CONFIRMED (paid, not deleted) tickets of that number.
export async function findTickets(phone) {
  const ph = String(phone).replace(/\D/g, '').slice(-10)
  if (ph.length !== 10) throw new Error('Enter a 10-digit mobile number')
  if (isDemo) {
    const d = dload()
    return d.bookings.filter((b) => b.status === 'paid' && !b.deleted_at && String(b.phone).replace(/\D/g, '').slice(-10) === ph)
      .map((b) => ({ booking: b, show: d.shows.find((s) => s.id === b.show_id) }))
  }
  const { data, error } = await sb.rpc('find_tickets', { p_phone: ph }); fail(error); return data || []
}
// Shrinks a phone screenshot to about 100-200 KB before uploading.
function compress(file) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file)
    img.onload = () => {
      const r = Math.min(1, 1100 / Math.max(img.width, img.height)), c = document.createElement('canvas')
      c.width = Math.round(img.width * r); c.height = Math.round(img.height * r)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url)
      c.toBlob((b) => (b ? res(b) : rej(new Error('Could not read this image'))), 'image/jpeg', 0.8)
    }
    img.onerror = () => rej(new Error('Please choose an image (JPG or PNG screenshot)'))
    img.src = url
  })
}
export async function submitProof(code, file) {
  const blob = await compress(file)
  if (isDemo) {
    const data = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob) })
    const d = dload(); const b = d.bookings.find((x) => x.code === code); if (b) { b.proof_path = 'demo'; b.proof_data = data } dsave(d); return
  }
  const path = `${code}/${Date.now()}.jpg`
  const up = await sb.storage.from('payment-proofs').upload(path, blob, { contentType: 'image/jpeg' }); fail(up.error)
  const { error } = await sb.rpc('submit_proof', { p_code: code, p_path: path }); fail(error)
}

/* ---------------- admin ---------------- */
export async function adminHasSession() {
  if (isDemo) return sessionStorage.getItem('nyt_admin') === '1'
  return !!(await sb.auth.getSession()).data.session
}
export async function adminSignIn(email, password) {
  if (isDemo) { if (password !== 'admin123') throw new Error('Wrong password (demo password is admin123)'); sessionStorage.setItem('nyt_admin', '1'); return }
  const { error } = await sb.auth.signInWithPassword({ email, password }); fail(error)
}
export async function adminSignOut() { if (isDemo) sessionStorage.removeItem('nyt_admin'); else await sb.auth.signOut() }
export async function adminLoad() {
  if (isDemo) { const d = dload(); return { shows: [...d.shows].sort((a, b) => a.show_date.localeCompare(b.show_date)), bookings: [...d.bookings].sort((a, b) => b.created_at.localeCompare(a.created_at)), settings: d.settings } }
  const [s, b, st] = await Promise.all([
    sb.from('shows').select('*').order('show_date'),
    sb.from('bookings').select('*').order('created_at', { ascending: false }),
    sb.from('settings').select('*').eq('id', 1).maybeSingle(),
  ])
  fail(s.error); fail(b.error); fail(st.error)
  return { shows: s.data, bookings: b.data, settings: st.data || {} }
}
export async function proofUrl(b) {
  if (!b.proof_path) return null
  if (isDemo) return b.proof_data
  const { data, error } = await sb.storage.from('payment-proofs').createSignedUrl(b.proof_path, 3600); fail(error); return data.signedUrl
}
export async function setBookingStatus(id, status) {
  if (isDemo) { const d = dload(); const b = d.bookings.find((x) => x.id === id); b.status = status; dsave(d); return }
  const { error } = await sb.from('bookings').update({ status }).eq('id', id); fail(error)
}
// "Delete" never removes the row: it only hides it (deleted_at) and frees the seats. Admin can see / restore it under Bookings > Deleted.
export async function deleteBooking(id) {
  const at = new Date().toISOString()
  if (isDemo) { const d = dload(); const b = d.bookings.find((x) => x.id === id); b.deleted_at = at; dsave(d); return }
  const { error } = await sb.from('bookings').update({ deleted_at: at }).eq('id', id); fail(error)
}
export async function restoreBooking(id) {
  if (isDemo) { const d = dload(); const b = d.bookings.find((x) => x.id === id); b.deleted_at = null; dsave(d); return }
  const { error } = await sb.from('bookings').update({ deleted_at: null }).eq('id', id); fail(error)
}
export async function saveShow(show) {
  const row = { show_date: show.show_date, start_time: show.start_time, singer: show.singer, price: Number(show.price), capacity: Number(show.capacity), active: !!show.active }
  if (isDemo) { const d = dload(); if (show.id) Object.assign(d.shows.find((s) => s.id === show.id), row); else d.shows.push({ ...row, id: ++d.seq }); dsave(d); return }
  const q = show.id ? sb.from('shows').update(row).eq('id', show.id) : sb.from('shows').insert(row)
  const { error } = await q; fail(error)
}
export async function deleteShow(id) {
  if (isDemo) { const d = dload(); if (d.bookings.some((b) => b.show_id === id)) throw new Error('This show has bookings. Turn it off instead of deleting.'); d.shows = d.shows.filter((s) => s.id !== id); dsave(d); return }
  const { error } = await sb.from('shows').delete().eq('id', id)
  if (error) throw new Error('This show has bookings. Turn it off instead of deleting.')
}
export async function saveSettings(s) {
  const row = { id: 1, upi_id: s.upi_id || '', upi_name: s.upi_name || '', phone: s.phone || '' }
  if (isDemo) { const d = dload(); d.settings = row; dsave(d); return }
  const { error } = await sb.from('settings').upsert(row); fail(error)
}
export async function addCounterBooking({ show_id, name, phone, qty }) {
  const show_idn = Number(show_id)
  phone = String(phone).replace(/\D/g, '').slice(-10)
  if (phone.length !== 10) throw new Error('Enter a 10-digit mobile number')
  name = name.trim()
  if (isDemo) {
    const d = dload(); const s = d.shows.find((x) => x.id === show_idn)
    const b = { id: ++d.seq, code: genCode(), show_id: s.id, name, phone, email: '', qty, amount: s.price * qty, status: 'paid', proof_path: null, checked_in: false, checked_in_at: null, created_at: new Date().toISOString() }
    d.bookings.push(b); dsave(d); return b
  }
  const { data: s, error: e1 } = await sb.from('shows').select('price').eq('id', show_idn).single(); fail(e1)
  const row = { code: genCode(), show_id: show_idn, name, phone, email: '', qty, amount: s.price * qty, status: 'paid', proof_path: null }
  const { data, error } = await sb.from('bookings').insert(row).select().single(); fail(error); return data
}
export async function lookupTicket(code) {
  code = code.trim().toUpperCase()
  if (isDemo) { const d = dload(); const b = d.bookings.find((x) => x.code === code); return b ? { booking: b, show: d.shows.find((s) => s.id === b.show_id) } : null }
  const { data: b, error } = await sb.from('bookings').select('*').eq('code', code).maybeSingle(); fail(error)
  if (!b) return null
  const { data: show } = await sb.from('shows').select('*').eq('id', b.show_id).single()
  return { booking: b, show }
}
export async function admitTicket(id) {
  const now = new Date().toISOString()
  if (isDemo) { const d = dload(); const b = d.bookings.find((x) => x.id === id); if (b.checked_in) return false; b.checked_in = true; b.checked_in_at = now; dsave(d); return true }
  const { data, error } = await sb.from('bookings').update({ checked_in: true, checked_in_at: now }).eq('id', id).eq('checked_in', false).select(); fail(error)
  return data.length > 0
}
