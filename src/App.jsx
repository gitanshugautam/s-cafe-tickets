import { Routes, Route, Link, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import Home from './pages/Home'
import Book from './pages/Book'
import Ticket from './pages/Ticket'
import Admin from './admin/Admin'
import { BRAND } from './config'
import { WhatsAppFab } from './components'

export default function App() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const admin = pathname.startsWith('/admin')
  return (
    <div className="min-h-screen">
      {!admin && (
        <header className="glass-band sticky top-0 z-20 !border-t-0">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
            <Link to="/" className="flex min-w-0 items-center gap-3">
              <img src={BRAND.logo} alt="" className="h-11 w-auto shrink-0 drop-shadow" onError={(e) => (e.currentTarget.style.display = 'none')} />
              <span className="truncate font-display text-lg font-bold text-ink">{BRAND.name}</span>
            </Link>
            <nav className="flex shrink-0 items-center gap-1 text-sm sm:gap-3">
              <a href="/#my-ticket" className="rounded-xl px-3 py-2 font-semibold text-ink/70 hover:bg-white/60 hover:text-ink">My ticket</a>
              <a href="/#lineup" className="btn-gold !px-4 !py-2 text-sm">Book tickets</a>
            </nav>
          </div>
        </header>
      )}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/book/:showId" element={<Book />} />
        <Route path="/ticket/:code" element={<Ticket />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<Home />} />
      </Routes>
      {!admin && <WhatsAppFab />}
    </div>
  )
}
