import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as api from '../api'
import { BRAND } from '../config'
import { fmtDate, fmtTime, holdsSeat, money, showStats, todayStr } from '../lib'
import { downloadTicketPdf } from '../ticketPdf'

const TABS = ['Overview', 'Bookings', 'Shows', 'Scan', 'Settings']

export default function Admin() {
  const [authed, setAuthed] = useState(null)
  useEffect(() => { api.adminHasSession().then(setAuthed).catch(() => setAuthed(false)) }, [])
  if (authed === null) return <p className="p-10 text-center text-ink/60">Loading…</p>
  if (!authed) return <Login onDone={() => setAuthed(true)} />
  return <Panel onLogout={async () => { await api.adminSignOut(); setAuthed(false) }} />
}

function Login({ onDone }) {
  const [email, setEmail] = useState(''), [pw, setPw] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  async function go(e) {
    e.preventDefault(); setBusy(true); setErr('')
    try { await api.adminSignIn(email, pw); onDone() } catch (ex) { setErr(ex.message); setBusy(false) }
  }
  return (
    <main className="hero-bg grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center text-white">
          <img src={BRAND.logo} alt="" className="mx-auto mb-3 h-16 w-auto rounded-lg" />
          <h1 className="text-2xl font-bold">{BRAND.name} admin</h1>
        </div>
        <form onSubmit={go} className="card space-y-4">
          {api.isDemo && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Test mode: password is <b>admin123</b>. Data is saved only in this browser.</p>}
          {!api.isDemo && <div><label className="label" htmlFor="em">Email</label><input id="em" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>}
          <div><label className="label" htmlFor="pw">Password</label><input id="pw" type="password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} required /></div>
          {err && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{err}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <Link to="/" className="mt-5 block text-center text-sm text-white/70 underline">Back to website</Link>
      </div>
    </main>
  )
}

function Panel({ onLogout }) {
  const [tab, setTab] = useState('Overview')
  const [data, setData] = useState(null)
  const [toast, setToast] = useState('')
  const [proof, setProof] = useState(null)
  const say = useCallback((m) => { setToast(m); setTimeout(() => setToast(''), 3000) }, [])
  const reload = useCallback(() => api.adminLoad().then(setData).catch((e) => say(e.message)), [say])
  useEffect(() => { reload(); const t = setInterval(reload, 20000); return () => clearInterval(t) }, [reload])
  const run = (fn, ok) => async (...a) => { try { const r = await fn(...a); if (ok) say(ok); await reload(); return r } catch (e) { say(e.message) } }
  const waiting = data ? data.bookings.filter((b) => b.status === 'pending' && b.proof_path && !b.deleted_at).length : 0
  const Btn = ({ t, mobile }) => (
    <button onClick={() => setTab(t)} aria-current={tab === t ? 'page' : undefined}
      className={mobile
        ? `relative flex flex-col items-center py-3 text-xs font-semibold ${tab === t ? 'text-brand' : 'text-ink/50'}`
        : `flex w-full items-center justify-between rounded-lg px-4 py-3 text-left font-semibold transition ${tab === t ? 'tile-red' : 'text-ink/75 hover:bg-white/60'}`}>
      <span>{t}</span>
      {t === 'Bookings' && waiting > 0 && <span className={mobile ? 'absolute left-1/2 top-1 ml-5 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[11px] text-white' : 'grid h-6 min-w-6 place-items-center rounded-full bg-brand px-1.5 text-xs text-white'}>{waiting}</span>}
      {mobile && tab === t && <span className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-brand" />}
    </button>
  )
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="glass-band hidden !border-y-0 border-r border-white/80 p-5 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div className="mb-8 flex items-center gap-3">
          <img src={BRAND.logo} alt="" className="h-11 w-auto" />
          <div className="min-w-0"><p className="truncate font-display font-bold">{BRAND.name}</p><p className="text-xs text-ink/60">Admin panel</p></div>
        </div>
        <nav className="space-y-1" aria-label="Admin sections">{TABS.map((t) => <Btn key={t} t={t} />)}</nav>
        <div className="mt-auto space-y-2 text-sm">
          <Link to="/" className="block rounded-xl px-4 py-2 text-ink/70 hover:bg-white/60">View website</Link>
          <button onClick={onLogout} className="block w-full rounded-xl px-4 py-2 text-left text-ink/70 hover:bg-white/60">Sign out</button>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="glass-band sticky top-0 z-20 flex items-center justify-between gap-3 !border-t-0 px-4 py-3 lg:hidden">
          <div className="flex min-w-0 items-center gap-2"><img src={BRAND.logo} alt="" className="h-9 w-auto" /><span className="truncate font-display font-bold">{BRAND.name}</span></div>
          <button onClick={onLogout} className="shrink-0 text-sm text-ink/70 underline">Sign out</button>
        </header>
        <main className="mx-auto max-w-4xl px-4 py-6 pb-28 lg:px-8 lg:pb-10">
          <h1 className="mb-5 text-2xl font-bold sm:text-3xl">{tab}</h1>
          {!data ? <p className="text-ink/60">Loading…</p> : <>
            {tab === 'Overview' && <Overview data={data} go={setTab} waiting={waiting} />}
            {tab === 'Bookings' && <Bookings data={data} run={run} say={say} showProof={setProof} />}
            {tab === 'Shows' && <Shows data={data} run={run} />}
            {tab === 'Scan' && <Scan say={say} reload={reload} />}
            {tab === 'Settings' && <Settings data={data} run={run} />}
          </>}
        </main>
      </div>
      <nav className="glass-band fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 lg:hidden" aria-label="Admin sections">{TABS.map((t) => <Btn key={t} t={t} mobile />)}</nav>
      {proof && <ProofModal b={proof} onClose={() => setProof(null)} />}
      {toast && <div role="status" className="fixed inset-x-4 bottom-20 z-40 mx-auto max-w-sm glass rounded-full px-5 py-3 text-center text-sm font-semibold text-ink lg:bottom-6">{toast}</div>}
    </div>
  )
}

function ProofModal({ b, onClose }) {
  const [url, setUrl] = useState(null), [err, setErr] = useState('')
  useEffect(() => { api.proofUrl(b).then(setUrl).catch((e) => setErr(e.message)) }, [b])
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Payment screenshot" onClick={onClose}>
      <div className="card max-h-full w-full max-w-md overflow-auto !bg-white/80" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <div><p className="font-bold">{b.name}</p><p className="text-sm text-ink/60">Should receive {money(b.amount)}. Check it in your bank or UPI app.</p></div>
          <button className="btn-line !px-3 !py-1.5 text-sm" onClick={onClose}>Close</button>
        </div>
        {err ? <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{err}</p> : url ? <img src={url} alt="Payment screenshot" className="mx-auto max-h-[70vh] rounded-lg" /> : <p className="text-ink/60">Loading…</p>}
      </div>
    </div>
  )
}

function Stat({ label, value, hint }) {
  return <div className="card !p-4"><p className="text-sm text-ink/60">{label}</p><p className="mt-1 font-display text-3xl font-bold text-brand">{value}</p>{hint && <p className="mt-1 text-xs text-ink/50">{hint}</p>}</div>
}

function Overview({ data, go, waiting }) {
  const rows = data.shows.map((s) => ({ s, ...showStats(s, data.bookings) }))
  const act = rows.filter((r) => r.s.active)
  const tot = (k) => act.reduce((a, r) => a + r[k], 0)
  const cap = act.reduce((a, r) => a + r.s.capacity, 0)
  return (
    <div className="space-y-6">
      {waiting > 0 && (
        <button onClick={() => go('Bookings')} className="flex w-full items-center justify-between gap-3 rounded-xl bg-sun2/70 p-4 text-left text-ink ring-1 ring-white/80 backdrop-blur">
          <span><b>{waiting}</b> payment screenshot{waiting > 1 ? 's' : ''} waiting for your approval</span><span className="font-semibold underline">Review</span>
        </button>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Tickets sold" value={tot('sold')} hint={`of ${cap} total seats`} />
        <Stat label="Seats left" value={tot('left')} hint="across all nights" />
        <Stat label="Revenue" value={money(tot('revenue'))} hint="confirmed payments" />
        <Stat label="Waiting approval" value={waiting} />
      </div>
      <section>
        <h2 className="mb-3 text-lg font-bold">Night by night</h2>
        <div className="space-y-3">
          {rows.map(({ s, sold, pending, left, revenue }) => {
            const d = fmtDate(s.show_date), pct = Math.min(100, Math.round(((sold + pending) / s.capacity) * 100))
            return (
              <div key={s.id} className={`card flex items-center gap-4 !p-4 ${s.active ? '' : 'opacity-50'}`}>
                <div className="w-14 shrink-0 rounded-xl tile-red py-1.5 text-center"><div className="font-display text-xl font-bold leading-none">{d.day}</div><div className="text-xs text-white/90">{d.mon}</div></div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2"><p className="truncate font-semibold">{s.singer}{!s.active && ' (hidden)'}</p><p className="shrink-0 font-semibold text-brand">{money(revenue)}</p></div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/70"><div className="h-full bg-leaf" style={{ width: `${pct}%` }} /></div>
                  <p className="mt-1 text-xs text-ink/60">{sold} sold · {pending} waiting · {left} left of {s.capacity} · {money(s.price)} each</p>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

const BADGE = { paid: 'bg-emerald-100 text-emerald-800', pending: 'bg-amber-100 text-amber-800', rejected: 'bg-red-100 text-red-700', deleted: 'bg-slate-200 text-slate-700' }

function Bookings({ data, run, say, showProof }) {
  const [filter, setFilter] = useState('Needs approval'), [q, setQ] = useState(''), [adding, setAdding] = useState(false)
  const showOf = useMemo(() => Object.fromEntries(data.shows.map((s) => [s.id, s])), [data.shows])
  const deletedCount = data.bookings.filter((b) => b.deleted_at).length
  const list = data.bookings.filter((b) => {
    if (filter === 'Deleted') { if (!b.deleted_at) return false }
    else if (b.deleted_at) return false
    if (filter === 'Needs approval' && !(b.status === 'pending' && b.proof_path)) return false
    if (filter === 'Paid' && b.status !== 'paid') return false
    if (filter === 'Rejected' && b.status !== 'rejected') return false
    if (filter === 'Unpaid' && !(b.status === 'pending' && !b.proof_path)) return false
    const t = q.trim().toLowerCase()
    return !t || [b.name, b.phone, b.code].some((v) => (v || '').toLowerCase().includes(t))
  })
  const wa = (b, s) => {
    const msg = `Hello ${b.name}, your ticket for ${s.singer} on ${fmtDate(s.show_date).full} at ${BRAND.name} is confirmed. Open your ticket here: ${location.origin}/ticket/${b.code}`
    return `https://wa.me/91${b.phone.replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(msg)}`
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <input className="input" placeholder="Search name, phone or ticket code" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search bookings" />
        <button className="btn-gold shrink-0" onClick={() => setAdding(!adding)}>{adding ? 'Close' : 'Add counter sale'}</button>
      </div>
      {adding && <Counter data={data} run={run} done={() => setAdding(false)} />}
      <div className="-mx-4 overflow-x-auto px-4"><div className="flex w-max gap-2">
        {['Needs approval', 'Paid', 'Unpaid', 'Rejected', 'All', 'Deleted'].map((f) => <button key={f} onClick={() => setFilter(f)} className={`btn !px-4 !py-2 text-sm ${filter === f ? 'tile-red' : 'border border-white/80 bg-white/50 text-ink backdrop-blur'}`}>{f}{f === 'Deleted' && deletedCount > 0 ? ` (${deletedCount})` : ''}</button>)}
      </div></div>
      <p className="text-sm text-ink/60">{filter === 'Deleted' ? 'Deleted entries are not counted in seats or revenue, but their record stays here. You can restore any of them.' : 'Open the screenshot, check in your bank or UPI app that the money arrived, then Approve. Rejecting or deleting frees the seats.'}</p>
      {list.length === 0 && <p className="card text-ink/70">Nothing here.</p>}
      {list.map((b) => {
        const s = showOf[b.show_id]
        return (
          <article key={b.id} className="card space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0"><p className="break-words font-bold">{b.name}</p><a className="text-sm text-brand underline" href={`tel:${b.phone}`}>{b.phone}</a></div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${BADGE[b.deleted_at ? 'deleted' : b.status]}`}>{b.deleted_at ? `deleted (was ${b.status})` : b.status === 'pending' && !holdsSeat(b) ? 'expired' : b.status}{b.checked_in ? ' · entered' : ''}</span>
            </div>
            <p className="text-sm text-ink/80">{s ? `${fmtDate(s.show_date).day} ${fmtDate(s.show_date).mon}, ${s.singer}` : 'Deleted show'} · {b.qty} {b.qty > 1 ? 'people' : 'person'} · <b>{money(b.amount)}</b></p>
            <p className="break-all text-xs text-ink/50">Code {b.code} · booked {new Date(b.created_at).toLocaleString('en-IN')}{b.deleted_at ? ` · deleted ${new Date(b.deleted_at).toLocaleString('en-IN')}` : ''}</p>
            <div className="flex flex-wrap gap-2">
              {b.proof_path && <button className="btn-line !py-2 text-sm" onClick={() => showProof(b)}>View screenshot</button>}
              {b.deleted_at ? (
                <button className="btn-primary !py-2 text-sm" onClick={() => run(api.restoreBooking, 'Restored')(b.id)}>Restore</button>
              ) : <>
                {b.status !== 'paid' && <button className="btn-primary !py-2 text-sm" onClick={() => run(api.setBookingStatus, 'Approved. Ticket is ready for the customer.')(b.id, 'paid')}>Approve</button>}
                {b.status === 'paid' && s && <button className="btn-primary !py-2 text-sm" onClick={() => downloadTicketPdf({ booking: b, show: s })}>Download ticket</button>}
                {b.status !== 'rejected' && <button className="btn-line !py-2 text-sm" onClick={() => confirm('Reject this booking and free its seats?') && run(api.setBookingStatus, 'Rejected')(b.id, 'rejected')}>Reject</button>}
                {b.status === 'paid' && s && <a className="btn-gold !py-2 text-sm" href={wa(b, s)} target="_blank" rel="noreferrer">Send on WhatsApp</a>}
                {b.status === 'paid' && <Link className="btn-line !py-2 text-sm" to={`/ticket/${b.code}`} target="_blank">Open ticket</Link>}
                <button className="btn !py-2 text-sm text-wine hover:bg-wine/10" onClick={() => confirm('Delete this entry? It will be hidden and its seats freed, but the record stays under Deleted and can be restored.') && run(api.deleteBooking, 'Deleted. Record is kept under Deleted.')(b.id)}>Delete</button>
              </>}
            </div>
          </article>
        )
      })}
    </div>
  )
}

function Counter({ data, run, done }) {
  const act = data.shows.filter((s) => s.active)
  const [f, setF] = useState({ show_id: act[0]?.id || '', name: '', phone: '', qty: 1 })
  const [made, setMade] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const show = data.shows.find((s) => String(s.id) === String(f.show_id))
  const price = show?.price || 0
  async function create(e) {
    e.preventDefault()
    const b = await run(api.addCounterBooking, 'Ticket created')({ ...f, qty: Number(f.qty) })
    if (b) { setMade({ booking: b, show }); setF({ ...f, name: '', phone: '', qty: 1 }) }
  }
  return (
    <div className="space-y-3">
      <form className="card grid gap-3 sm:grid-cols-2" onSubmit={create}>
        <select className="input sm:col-span-2" value={f.show_id} onChange={set('show_id')} aria-label="Night">{act.map((s) => <option key={s.id} value={s.id}>{fmtDate(s.show_date).day} {fmtDate(s.show_date).mon} · {s.singer}</option>)}</select>
        <input className="input" placeholder="Name" value={f.name} onChange={set('name')} required />
        <input className="input" placeholder="Phone (10 digits)" inputMode="numeric" value={f.phone} onChange={set('phone')} required />
        <input className="input" type="number" min="1" max="20" value={f.qty} onChange={set('qty')} aria-label="People" />
        <button className="btn-primary">Create paid ticket · {money(price * f.qty)}</button>
      </form>
      {made && (
        <div className="card flex flex-wrap items-center justify-between gap-3 !border-emerald-300 !bg-emerald-50">
          <p className="text-sm text-emerald-900"><b>{made.booking.name}</b> · {made.booking.qty} {made.booking.qty > 1 ? 'people' : 'person'} · {money(made.booking.amount)} · ticket ready</p>
          <div className="flex gap-2">
            <button className="btn-primary !py-2 text-sm" onClick={() => downloadTicketPdf(made)}>Download ticket</button>
            <button className="btn-line !py-2 text-sm" onClick={() => { setMade(null); done() }}>Close</button>
          </div>
        </div>
      )}
    </div>
  )
}

function ShowRow({ show, run }) {
  const [s, setS] = useState(show)
  useEffect(() => setS(show), [show])
  const set = (k) => (e) => setS({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const dirty = JSON.stringify(s) !== JSON.stringify(show)
  return (
    <div className="card grid grid-cols-2 gap-3 sm:grid-cols-6">
      <div className="sm:col-span-2"><label className="label">Date</label><input type="date" className="input" value={s.show_date} onChange={set('show_date')} /></div>
      <div><label className="label">Time</label><input type="time" className="input" value={(s.start_time || '').slice(0, 5)} onChange={set('start_time')} /></div>
      <div className="col-span-2 sm:col-span-3"><label className="label">Singer</label><input className="input" value={s.singer} onChange={set('singer')} /></div>
      <div><label className="label">Price (₹)</label><input type="number" min="0" className="input" value={s.price} onChange={set('price')} /></div>
      <div><label className="label">Seats</label><input type="number" min="1" className="input" value={s.capacity} onChange={set('capacity')} /></div>
      <label className="flex items-center gap-2 self-end pb-3 text-sm"><input type="checkbox" className="h-5 w-5" checked={s.active} onChange={set('active')} /> Show on website</label>
      <div className="col-span-2 flex gap-2 self-end sm:col-span-2">
        <button className="btn-primary !py-2 text-sm" disabled={!dirty} onClick={() => run(api.saveShow, 'Saved')({ ...s, start_time: s.start_time.length === 5 ? s.start_time + ':00' : s.start_time })}>Save</button>
        <button className="btn-line !py-2 text-sm" onClick={() => confirm('Delete this night?') && run(api.deleteShow, 'Deleted')(s.id)}>Delete</button>
      </div>
    </div>
  )
}
function Shows({ data, run }) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink/60">Change singer, date, price or seats any time. Do not set seats below the number already sold.</p>
      {data.shows.map((s) => <ShowRow key={s.id} show={s} run={run} />)}
      <button className="btn-gold w-full" onClick={() => run(api.saveShow, 'Night added (hidden until you tick Show on website)')({ show_date: todayStr(), start_time: '19:00:00', singer: 'New singer', price: 250, capacity: 30, active: false })}>Add a night</button>
    </div>
  )
}

function Scanner({ onCode }) {
  useEffect(() => {
    let q, stopped = false
    import('html5-qrcode').then(({ Html5Qrcode }) => {
      if (stopped) return
      q = new Html5Qrcode('qr-reader')
      q.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 220, height: 220 } }, (t) => onCode(t), () => {}).catch(() => alert('Camera could not start. Allow camera permission, or type the code instead.'))
    })
    return () => { stopped = true; if (q) q.stop().then(() => q.clear()).catch(() => {}) }
  }, [])
  return <div id="qr-reader" className="mx-auto w-full max-w-sm overflow-hidden rounded-xl" />
}
function Scan({ say, reload }) {
  const [cam, setCam] = useState(false), [code, setCode] = useState(''), [res, setRes] = useState(null)
  const busy = useRef(false)
  async function look(c) {
    if (busy.current || !c.trim()) return
    busy.current = true
    try { setCam(false); setRes((await api.lookupTicket(c)) || { missing: c }) } catch (e) { say(e.message) } finally { busy.current = false }
  }
  async function admit(b) { const ok = await api.admitTicket(b.id); say(ok ? 'Entry recorded' : 'Already used'); setRes(null); setCode(''); reload() }
  const b = res?.booking, s = res?.show
  let problem = ''
  if (res?.missing) problem = 'Ticket not found'
  else if (b?.deleted_at) problem = 'This ticket was deleted. Do not allow entry.'
  else if (b && b.status !== 'paid') problem = 'Not paid. Do not allow entry.'
  else if (b?.checked_in) problem = `Already used at ${new Date(b.checked_in_at).toLocaleString('en-IN')}`
  return (
    <div className="mx-auto max-w-md space-y-4">
      {cam ? <><Scanner onCode={look} /><button className="btn-line w-full" onClick={() => setCam(false)}>Stop camera</button></> : <button className="btn-primary w-full" onClick={() => { setRes(null); setCam(true) }}>Scan QR with camera</button>}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); look(code) }}>
        <input className="input" placeholder="Or type ticket code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoCapitalize="characters" />
        <button className="btn-line shrink-0">Check</button>
      </form>
      {res && (
        <div className={`card border-2 ${problem ? 'border-red-500' : 'border-emerald-500'}`}>
          {problem ? <p className="text-xl font-bold text-red-700">{problem}</p> : <p className="text-xl font-bold text-emerald-700">Valid ticket</p>}
          {b && s && <div className="mt-3 space-y-1 text-sm"><p className="text-lg font-bold">{b.name} · {b.qty} {b.qty > 1 ? 'people' : 'person'}</p><p>{s.singer}, {fmtDate(s.show_date).full} {fmtTime(s.start_time)}</p>{s.show_date !== todayStr() && <p className="font-semibold text-amber-700">Note: this ticket is for another date.</p>}</div>}
          {b && !problem && <button className="btn-primary mt-4 w-full" onClick={() => admit(b)}>Admit {b.qty}</button>}
        </div>
      )}
    </div>
  )
}

function Settings({ data, run }) {
  const [s, setS] = useState({ upi_id: '', upi_name: '', phone: '', ...data.settings })
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value })
  return (
    <form className="card max-w-md space-y-4" onSubmit={(e) => { e.preventDefault(); run(api.saveSettings, 'Saved')(s) }}>
      <p className="text-sm text-ink/60">The payment QR on the website is made from this UPI ID and the ticket amount. Enter the cafe's real UPI ID before going live.</p>
      <div><label className="label">UPI ID that receives the money</label><input className="input" value={s.upi_id} onChange={set('upi_id')} placeholder="name@bank" /></div>
      <div><label className="label">Name shown in UPI app</label><input className="input" value={s.upi_name} onChange={set('upi_name')} /></div>
      <div><label className="label">Contact phone shown on website</label><input className="input" value={s.phone} onChange={set('phone')} /></div>
      <button className="btn-primary w-full">Save settings</button>
    </form>
  )
}
