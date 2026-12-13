import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BRAND } from '../config'
import { listShows, getSettings, findTickets } from '../api'
import { fmtDate, fmtTime, money } from '../lib'
import { downloadTicketPdf } from '../ticketPdf'

function Photo({ src, i, className = '' }) {
  const [ok, setOk] = useState(true)
  if (!ok) return null
  return <img src={src} alt={`${BRAND.name} photo ${i + 1}`} loading="lazy" onError={() => setOk(false)} className={`w-full rounded-2xl object-cover ${className}`} />
}

const STEPS = [
  ['Choose your night', 'Pick the singer and date you like.'],
  ['Pay by UPI', 'Scan the QR with any UPI app and upload a screenshot of the payment.'],
  ['Get your ticket', 'Download the PDF ticket and show its QR code at the gate.'],
]

// Customer types the mobile number used while booking and downloads the confirmed ticket.
function FindTicket() {
  const [num, setNum] = useState(''), [list, setList] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  async function go(e) {
    e.preventDefault(); setErr(''); setList(null); setBusy(true)
    try { setList(await findTickets(num)) } catch (ex) { setErr(ex.message) }
    setBusy(false)
  }
  return (
    <section id="my-ticket" className="glass-band scroll-mt-16">
      <div className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-2xl font-bold sm:text-3xl">Download your ticket</h2>
        <p className="mt-1 text-ink/60">Already paid? Enter the mobile number you booked with. Tickets show up here once your payment is confirmed.</p>
        <form onSubmit={go} className="mt-5 flex max-w-lg flex-col gap-3 sm:flex-row">
          <input className="input" inputMode="numeric" placeholder="10-digit mobile number" value={num} onChange={(e) => setNum(e.target.value)} aria-label="Mobile number" required />
          <button className="btn-primary shrink-0" disabled={busy}>{busy ? 'Searching…' : 'Find my ticket'}</button>
        </form>
        {err && <p role="alert" className="mt-3 max-w-lg rounded-xl bg-red-100/70 p-3 text-sm text-red-700">{err}</p>}
        {list && list.length === 0 && <p className="mt-4 max-w-lg rounded-xl bg-amber-100/70 p-3 text-sm text-amber-900">No confirmed ticket found for this number. If you have just paid, please wait a few minutes for confirmation. Need help? Message us on WhatsApp.</p>}
        {list && list.length > 0 && (
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map(({ booking: b, show: s }) => (
              <div key={b.code} className="rounded-2xl border border-white/80 bg-white/50 p-4 shadow-sm backdrop-blur">
                <p className="font-display text-lg font-bold">{s.singer}</p>
                <p className="text-sm text-ink/70">{fmtDate(s.show_date).full}, {fmtTime(s.start_time)}</p>
                <p className="mt-1 text-sm text-ink/70">{b.name} · {b.qty} {b.qty > 1 ? 'people' : 'person'} · {money(b.amount)}</p>
                <div className="mt-3 flex gap-2">
                  <button className="btn-primary !py-2 text-sm" onClick={() => downloadTicketPdf({ booking: b, show: s })}>Download PDF</button>
                  <Link className="btn-line !py-2 text-sm" to={`/ticket/${b.code}`}>View</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default function Home() {
  const [shows, setShows] = useState(null)
  const [err, setErr] = useState('')
  const [phone, setPhone] = useState(BRAND.phone)
  useEffect(() => {
    listShows().then(setShows).catch((e) => setErr(e.message))
    getSettings().then((s) => s?.phone && setPhone(s.phone)).catch(() => {})
  }, [])
  const first = shows?.[0], last = shows?.[shows.length - 1]
  const minPrice = shows?.length ? Math.min(...shows.map((s) => s.price)) : null
  return (
    <main>
      <section className="hero-bg">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 lg:grid-cols-2 lg:py-20">
          <div>
            {first && last && <p className="mb-3 inline-block rounded-full bg-white/60 px-3 py-1 text-sm font-semibold text-brand ring-1 ring-white/80 backdrop-blur">{fmtDate(first.show_date).day} {fmtDate(first.show_date).mon} to {fmtDate(last.show_date).day} {fmtDate(last.show_date).mon}</p>}
            <h1 className="text-4xl font-bold leading-tight sm:text-6xl">{BRAND.eventTitle}</h1>
            <p className="mt-4 max-w-lg text-lg text-ink/70">{BRAND.tagline}</p>
            <ul className="mt-6 space-y-2 text-ink/85">
              {minPrice !== null && <li>Entry from {money(minPrice)} per person</li>}
              <li>Limited seats every night</li>
              <li>Each ticket is valid for one night only</li>
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#lineup" className="btn-gold">See lineup and book</a>
              <a href={BRAND.mapUrl} target="_blank" rel="noreferrer" className="btn-line">Get directions</a>
            </div>
          </div>
          <Photo src={BRAND.photos[0]} i={0} className="h-72 object-[50%_40%] border-4 border-white/70 shadow-[0_20px_50px_-20px_rgba(42,47,69,.45)] sm:h-96 lg:h-[28rem]" />
        </div>
        <div className="gold-rule" />
      </section>

      <section id="lineup" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-12">
        <h2 className="text-2xl font-bold sm:text-3xl">Lineup</h2>
        <p className="mt-1 text-ink/60">One night, one singer. Pick the date that suits you.</p>
        {err && <p className="mt-6 rounded-lg bg-red-50 p-4 text-red-700">Could not load shows: {err}</p>}
        {!shows && !err && <p className="mt-6 text-ink/60">Loading lineup…</p>}
        {shows?.length === 0 && <p className="mt-6 text-ink/70">The lineup will be announced soon.</p>}
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shows?.map((s) => {
            const d = fmtDate(s.show_date), left = Math.max(0, s.capacity - s.taken), out = left <= 0
            const pct = Math.min(100, Math.round((s.taken / s.capacity) * 100))
            return (
              <article key={s.id} className="card flex flex-col !p-5">
                <div className="flex items-start gap-4">
                  <div className="w-16 shrink-0 rounded-2xl tile-red py-2 text-center">
                    <div className="font-display text-3xl font-bold leading-none">{d.day}</div>
                    <div className="text-sm font-semibold text-white/90">{d.mon}</div>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm text-ink/60">{d.wd}, {fmtTime(s.start_time)}</p>
                    <h3 className="break-words text-xl font-bold leading-tight">{s.singer}</h3>
                  </div>
                </div>
                <div className="mt-5">
                  <div className="h-2 overflow-hidden rounded-full bg-white/70 shadow-inner" role="img" aria-label={`${pct}% booked`}><div className={`h-full ${left <= 8 ? 'bg-brand' : 'bg-leaf'}`} style={{ width: `${pct}%` }} /></div>
                  <p className={`mt-1.5 text-sm ${left <= 8 && !out ? 'font-semibold text-wine' : 'text-ink/60'}`}>{out ? 'Sold out' : left <= 8 ? `Only ${left} seats left` : `${left} of ${s.capacity} seats left`}</p>
                </div>
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/80 pt-4">
                  <div className="font-display text-2xl font-bold">{money(s.price)}</div>
                  {out ? <span className="btn bg-white/60 text-ink/50">Sold out</span> : <Link to={`/book/${s.id}`} className="btn-primary">Book now</Link>}
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <FindTicket />

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-2xl font-bold sm:text-3xl">How booking works</h2>
        <ol className="mt-6 grid gap-6 sm:grid-cols-3">
          {STEPS.map(([t, p], i) => (
            <li key={t} className="flex gap-4">
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-bold ${['tile-red','tile-sun','tile-sky'][i]}`}>{i + 1}</span>
              <div><h3 className="font-bold">{t}</h3><p className="mt-1 text-ink/70">{p}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section className="glass-band">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Find us</h2>
            <p className="mt-3 text-ink/70">{BRAND.address}</p>
            <a href={BRAND.mapUrl} target="_blank" rel="noreferrer" className="btn-primary mt-5">Open in Google Maps</a>
            {BRAND.photos.length > 1 && (
              <div className="mt-8 grid grid-cols-3 gap-3">
                {BRAND.photos.slice(1).map((p, i) => <Photo key={p} src={p} i={i + 1} className="aspect-[3/4]" />)}
              </div>
            )}
          </div>
          <iframe title="The S Cafe on Google Maps" src={BRAND.mapEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-80 w-full rounded-3xl border-4 border-white/70 shadow-lg lg:h-full lg:min-h-[24rem]" />
        </div>
      </section>

      <footer className="glass-band text-ink/75">
        <div className="gold-rule" />
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div><p className="font-display text-lg font-bold text-ink">{BRAND.name}</p><p>{BRAND.address}</p></div>
          <p>Questions? Call <a className="font-semibold text-brand underline" href={`tel:${phone.replace(/\s/g, '')}`}>{phone}</a></p>
          <Link to="/admin" className="text-ink/40 hover:text-ink">Staff login</Link>
        </div>
      </footer>
    </main>
  )
}
