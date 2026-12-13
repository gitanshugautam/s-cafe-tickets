import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { BRAND } from '../config'
import { getBooking, getSettings, submitProof } from '../api'
import { fmtDate, fmtTime, money } from '../lib'
import { downloadTicketPdf } from '../ticketPdf'
import { Steps } from '../components'
import { Summary } from './Book'

function Pay({ booking, settings, onDone }) {
  const [qr, setQr] = useState('')
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const link = `upi://pay?pa=${encodeURIComponent(settings.upi_id || '')}&pn=${encodeURIComponent(settings.upi_name || BRAND.name)}&am=${booking.amount}&cu=INR&tn=${booking.code}`
  useEffect(() => { QRCode.toDataURL(link, { margin: 1, width: 420 }).then(setQr) }, [link])
  useEffect(() => { if (!file) return setPreview(''); const u = URL.createObjectURL(file); setPreview(u); return () => URL.revokeObjectURL(u) }, [file])
  async function send(e) {
    e.preventDefault(); setErr('')
    if (!file) return setErr('Please choose your payment screenshot first')
    if (file.size > 15 * 1024 * 1024) return setErr('This file is too large. Choose a normal phone screenshot.')
    setBusy(true)
    try { await submitProof(booking.code, file); onDone() } catch (ex) { setErr(ex.message); setBusy(false) }
  }
  if (!settings.upi_id) return <p className="card">Payment details are not set up yet. Please call {settings.phone || BRAND.phone}.</p>
  return (
    <div className="card space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Pay {money(booking.amount)}</h2>
        <p className="mt-1 text-sm text-ink/60">Your seats are held for {BRAND.holdMinutes} minutes. Pay the exact amount.</p>
      </div>
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/80 bg-white/40 p-5">
        <div className="w-52 rounded-2xl bg-white p-3 shadow-md">{qr && <img src={qr} alt="UPI payment QR code" className="w-full" />}</div>
        <p className="text-center text-sm text-ink/70">Scan with GPay, PhonePe, Paytm or any UPI app. The amount is filled in for you.</p>
        <a href={link} className="btn-primary w-full sm:hidden">Pay with UPI app</a>
      </div>
      <div className="flex items-center justify-between gap-3 rounded-xl border border-white/80 bg-white/50 px-4 py-3 text-sm">
        <div className="min-w-0"><p className="text-ink/60">UPI ID</p><p className="break-all font-semibold">{settings.upi_id}</p></div>
        <button type="button" className="btn-line !px-3 !py-2 text-sm" onClick={() => { navigator.clipboard?.writeText(settings.upi_id); setCopied(true); setTimeout(() => setCopied(false), 2000) }}>{copied ? 'Copied' : 'Copy'}</button>
      </div>
      <form onSubmit={send} className="space-y-3 border-t border-white/80 pt-6">
        <div>
          <p className="label">Upload payment screenshot</p>
          <label htmlFor="proof" className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-sky/60 bg-white/40 p-5 text-center hover:border-brand">
            {preview ? <img src={preview} alt="Your payment screenshot" className="max-h-56 rounded-lg" /> : <span className="font-semibold text-brand">Tap to choose screenshot</span>}
            <span className="text-sm text-ink/60">{file ? file.name : 'Screenshot of the "Payment successful" screen'}</span>
          </label>
          <input id="proof" type="file" accept="image/*" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        </div>
        {err && <p role="alert" className="rounded-xl bg-red-100/70 p-3 text-sm text-red-700">{err}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Uploading…' : 'Submit payment screenshot'}</button>
      </form>
    </div>
  )
}

function TicketCard({ b, show, qr }) {
  const d = fmtDate(show.show_date)
  return (
    <div className="ticket overflow-hidden">
      <div className="flex items-center gap-3 border-b border-white/70 bg-gradient-to-r from-brand to-[#F6797E] px-5 py-4 text-white">
        <img src={BRAND.logo} alt="" className="h-12 w-auto shrink-0 drop-shadow" onError={(e) => (e.currentTarget.style.display = 'none')} />
        <div className="min-w-0"><p className="truncate font-display text-lg font-bold">{BRAND.name}</p><p className="text-sm text-white/85">{BRAND.eventTitle}</p></div>
      </div>
      <div className="p-5">
        <p className="text-sm text-ink/60">Live performance</p>
        <h2 className="break-words text-2xl font-bold">{show.singer}</h2>
        <p className="mt-1 text-ink/70">{d.full} · {fmtTime(show.start_time)}</p>
        <a href={BRAND.mapUrl} target="_blank" rel="noreferrer" className="mt-1 block text-sm text-ink/60 underline decoration-sun decoration-2 underline-offset-2">{BRAND.address}</a>
        <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
          <div className="min-w-0"><p className="text-ink/60">Name</p><p className="break-words font-semibold">{b.name}</p></div>
          <div><p className="text-ink/60">People</p><p className="font-semibold">{b.qty}</p></div>
          <div><p className="text-ink/60">Paid</p><p className="font-semibold">{money(b.amount)}</p></div>
        </div>
      </div>
      <div className="perf" />
      <div className="flex flex-col items-center gap-2 p-5">
        {qr && <img src={qr} alt="Ticket QR code" className="w-44" />}
        <p className="font-mono text-lg font-bold tracking-widest">{b.code}</p>
        <p className="text-sm text-ink/60">Admit {b.qty} · valid on {d.full} only</p>
        <div className="mt-2 flex flex-col items-center">
          <img src={BRAND.stamp} alt="" className="h-10 w-auto" onError={(e) => (e.currentTarget.style.display = 'none')} />
          <p className="mt-1 text-xs text-ink/50">Digital stamp</p>
        </div>
      </div>
    </div>
  )
}

export default function Ticket() {
  const { code } = useParams()
  const [data, setData] = useState(undefined)
  const [settings, setSettings] = useState({})
  const [qr, setQr] = useState('')
  const [msg, setMsg] = useState('')
  const load = useCallback(() => getBooking(code).then(setData).catch(() => setData(null)), [code])
  useEffect(() => { load(); getSettings().then(setSettings).catch(() => {}) }, [load])
  const status = data?.booking?.status, proof = data?.booking?.proof_path
  useEffect(() => { if (data?.booking && status === 'paid') QRCode.toDataURL(data.booking.code, { margin: 1, width: 400 }).then(setQr) }, [data?.booking?.code, status])
  useEffect(() => { // re-check every 15s while waiting for approval
    if (status === 'pending' && proof) { const t = setInterval(load, 15000); return () => clearInterval(t) }
  }, [status, proof, load])

  if (data === undefined) return <p className="px-4 py-10 text-center text-ink/60">Loading…</p>
  if (!data) return <div className="px-4 py-10 text-center"><p>We could not find this ticket. Please check the link.</p><Link to="/" className="btn-primary mt-4">Home</Link></div>
  const { booking: b, show } = data
  const phone = settings.phone || BRAND.phone
  const step = status === 'paid' ? 3 : 2

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-6">
      <h1 className="mb-4 text-2xl font-bold sm:text-3xl">{status === 'paid' ? 'Your ticket' : status === 'rejected' ? 'Booking cancelled' : 'Complete your payment'}</h1>
      {status !== 'rejected' && <Steps current={step} />}

      {status === 'pending' && !proof && (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="lg:order-2 lg:col-span-2"><Summary show={show} qty={b.qty} total={b.amount} /></div>
          <div className="lg:order-1 lg:col-span-3"><Pay booking={b} settings={settings} onDone={load} /></div>
        </div>
      )}
      {status === 'pending' && proof && (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="lg:order-2 lg:col-span-2"><Summary show={show} qty={b.qty} total={b.amount} /></div>
          <div className="card text-center lg:order-1 lg:col-span-3">
            <h2 className="text-2xl font-bold">We are verifying your payment</h2>
            <p className="mt-3 text-ink/70">Your payment screenshot was received. Your ticket will appear on this page as soon as the payment is confirmed, usually within a few minutes. This page refreshes by itself.</p>
            <p className="mt-4 text-sm text-ink/50">Booking code: {b.code}. Keep this page link to come back later.</p>
          </div>
        </div>
      )}
      {status === 'paid' && (
        <div className="mx-auto max-w-md space-y-4">
          <p className="rounded-xl bg-green-100/70 p-3 text-center font-medium text-green-800 ring-1 ring-white/80">Payment confirmed. See you there!</p>
          <TicketCard b={b} show={show} qr={qr} />
          <button className="btn-primary w-full" onClick={() => downloadTicketPdf({ booking: b, show })}>Download PDF ticket</button>
          <button className="btn-line w-full" onClick={() => { navigator.clipboard?.writeText(location.href); setMsg('Link copied. Save it to open this ticket again.') }}>Copy ticket link</button>
          {msg && <p className="text-center text-sm text-ink/60">{msg}</p>}
        </div>
      )}
      {status === 'rejected' && <div className="card"><p className="text-ink/70">We could not match a payment to this booking. If you already paid, please call {phone} and share your payment screenshot.</p></div>}
    </main>
  )
}
