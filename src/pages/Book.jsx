import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BRAND } from '../config'
import { listShows, createBooking } from '../api'
import { fmtDate, fmtTime, money } from '../lib'
import { Steps } from '../components'

export function Summary({ show, qty, total }) {
  const d = fmtDate(show.show_date)
  return (
    <div className="card">
      <p className="text-sm text-ink/60">{BRAND.eventTitle}</p>
      <h2 className="mt-1 break-words text-xl font-bold">{show.singer}</h2>
      <p className="mt-1 text-ink/70">{d.full}, {fmtTime(show.start_time)}</p>
      <dl className="mt-4 space-y-2 border-t border-white/80 pt-4 text-sm">
        <div className="flex justify-between"><dt className="text-ink/60">Price per person</dt><dd>{money(show.price)}</dd></div>
        <div className="flex justify-between"><dt className="text-ink/60">People</dt><dd>{qty}</dd></div>
        <div className="flex justify-between border-t border-white/80 pt-2 text-base font-bold"><dt>Total</dt><dd className="text-brand">{money(total)}</dd></div>
      </dl>
      <p className="mt-4 text-xs text-ink/50">Valid only for the date shown.</p>
    </div>
  )
}

export default function Book() {
  const { showId } = useParams()
  const nav = useNavigate()
  const [show, setShow] = useState(undefined)
  const [f, setF] = useState({ name: '', phone: '', email: '', qty: 1 })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { listShows().then((l) => setShow(l.find((s) => String(s.id) === showId) || null)).catch((e) => { setErr(e.message); setShow(null) }) }, [showId])

  if (show === undefined) return <p className="px-4 py-10 text-center text-ink/60">Loading…</p>
  if (!show) return <div className="px-4 py-10 text-center"><p>{err || 'This show is not available.'}</p><Link to="/" className="btn-primary mt-4">See all nights</Link></div>
  const left = show.capacity - show.taken
  const maxQty = Math.max(1, Math.min(BRAND.maxPerBooking, left))
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault(); setErr('')
    if (f.name.trim().length < 2) return setErr('Enter your full name')
    const ph = f.phone.replace(/\D/g, '').slice(-10)
    if (ph.length !== 10) return setErr('Enter a 10-digit mobile number')
    setBusy(true)
    try {
      const b = await createBooking({ show_id: show.id, name: f.name.trim(), phone: ph, email: f.email.trim(), qty: Number(f.qty) })
      nav(`/ticket/${b.code}`)
    } catch (ex) { setErr(ex.message); setBusy(false) }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-6">
      <Link to="/#lineup" className="text-sm text-ink/60 underline">Back to lineup</Link>
      <h1 className="mb-4 mt-3 text-2xl font-bold sm:text-3xl">Book your tickets</h1>
      <Steps current={1} />
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:order-2 lg:col-span-2"><Summary show={show} qty={f.qty} total={show.price * f.qty} /></div>
        <form onSubmit={submit} className="card space-y-4 lg:order-1 lg:col-span-3">
          <div><label className="label" htmlFor="n">Full name</label><input id="n" className="input" value={f.name} onChange={set('name')} autoComplete="name" required /></div>
          <div><label className="label" htmlFor="p">Mobile number</label><input id="p" className="input" inputMode="numeric" value={f.phone} onChange={set('phone')} autoComplete="tel" placeholder="10-digit number" required /></div>
          <div><label className="label" htmlFor="e">Email (optional)</label><input id="e" type="email" className="input" value={f.email} onChange={set('email')} autoComplete="email" /></div>
          <div>
            <span className="label">Number of people</span>
            <div className="inline-flex items-center rounded-xl border border-white/90 bg-white/60">
              <button type="button" className="px-5 py-3 text-xl" onClick={() => setF({ ...f, qty: Math.max(1, f.qty - 1) })} aria-label="Fewer people">-</button>
              <span className="w-10 text-center font-display text-xl font-bold">{f.qty}</span>
              <button type="button" className="px-5 py-3 text-xl" onClick={() => setF({ ...f, qty: Math.min(maxQty, f.qty + 1) })} aria-label="More people">+</button>
            </div>
            <p className="mt-1.5 text-sm text-ink/60">{left} seats left for this night</p>
          </div>
          {err && <p role="alert" className="rounded-xl bg-red-100/70 p-3 text-sm text-red-700">{err}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Please wait…' : `Continue to payment · ${money(show.price * f.qty)}`}</button>
        </form>
      </div>
    </main>
  )
}
