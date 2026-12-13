import { useState } from 'react'
import { BRAND } from './config'

export function Steps({ current }) {
  const items = ['Your details', 'Payment', 'Ticket']
  return (
    <ol className="mb-6 flex items-center gap-2 text-sm" aria-label="Booking steps">
      {items.map((t, i) => {
        const n = i + 1, done = n < current, on = n === current
        return (
          <li key={t} className="flex min-w-0 items-center gap-2" aria-current={on ? 'step' : undefined}>
            <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${done ? 'tile-green' : on ? 'tile-red' : 'border border-white/80 bg-white/50 text-ink/50'}`}>{done ? '✓' : n}</span>
            <span className={`truncate ${on ? 'font-semibold' : 'text-ink/60'}`}>{t}</span>
            {n < items.length && <span className="h-px w-4 shrink-0 bg-ink/15 sm:w-8" />}
          </li>
        )
      })}
    </ol>
  )
}

export function WhatsAppIcon({ className = 'h-7 w-7' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  )
}

// Floating WhatsApp button with a small glass callout above it (shown on every public page)
export function WhatsAppFab() {
  const [open, setOpen] = useState(true)
  const href = `https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(BRAND.whatsappText)}`
  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2.5 sm:bottom-6 sm:right-6">
      {open && (
        <div className="glass relative flex max-w-[220px] items-start gap-2 rounded-2xl rounded-br-md py-2.5 pl-3.5 pr-2 text-[13px] font-semibold leading-snug text-ink">
          <a href={href} target="_blank" rel="noreferrer" className="block">Any query? Contact us on WhatsApp</a>
          <button onClick={() => setOpen(false)} aria-label="Close message" className="-mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-ink/60 hover:bg-white/60 hover:text-ink">×</button>
        </div>
      )}
      <a href={href} target="_blank" rel="noreferrer" aria-label="Chat with us on WhatsApp" className="relative grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg shadow-black/25 transition hover:scale-105">
        <span className="wa-ring absolute inset-0 rounded-full bg-[#25D366]" aria-hidden="true" />
        <WhatsAppIcon className="relative h-8 w-8" />
      </a>
    </div>
  )
}
