import { jsPDF } from 'jspdf'
import QRCode from 'qrcode'
import { BRAND } from './config'
import { fmtDate, fmtTime } from './lib'

async function loadImg(src) {
  try {
    const r = await fetch(src); if (!r.ok) return null
    const blob = await r.blob()
    const url = await new Promise((res) => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(blob) })
    const dim = await new Promise((res) => { const i = new Image(); i.onload = () => res([i.width, i.height]); i.onerror = () => res(null); i.src = url })
    if (!dim) return null
    return { url, w: dim[0], h: dim[1], fmt: /image\/jpe?g/.test(url) ? 'JPEG' : 'PNG' }
  } catch { return null }
}
const fit = (im, mw, mh) => { const r = Math.min(mw / im.w, mh / im.h); return [im.w * r, im.h * r] }

// Draws the ticket. All layout is here: edit the numbers if you want to move things.
export async function downloadTicketPdf({ booking, show }) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [200, 80] })
  const [logo, stamp, qr] = await Promise.all([loadImg(BRAND.logo), loadImg(BRAND.stamp), QRCode.toDataURL(booking.code, { margin: 1, width: 500 })])
  doc.setFillColor('#FFFFFF'); doc.rect(0, 0, 200, 80, 'F')
  doc.setFillColor('#E8434A'); doc.rect(150, 0, 50, 80, 'F')
  const bar = ['#E8434A', '#FFC93C', '#34B86A', '#3CB4F0']; bar.forEach((c, i) => { doc.setFillColor(c); doc.rect(150 + i * 12.5, 0, 12.5, 2.2, 'F') })
  doc.setFillColor('#FFFBF4'); doc.rect(0, 0, 150, 80, 'F')
  doc.setDrawColor('#3CB4F0'); doc.setLineWidth(0.5); doc.roundedRect(3, 3, 144, 74, 3, 3)
  doc.setDrawColor('#A6AAB4'); doc.setLineDashPattern([1.5, 1.5], 0); doc.line(150, 0, 150, 80); doc.setLineDashPattern([], 0)

  let x = 9
  if (logo) { const [w, h] = fit(logo, 32, 16); doc.addImage(logo.url, logo.fmt, 9, 7, w, h); x = 9 + w + 5 }
  doc.setTextColor('#2A2F45'); doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text(BRAND.name, x, 13, { maxWidth: 135 - x })
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor('#5E6370'); doc.text(BRAND.eventTitle, x, 18.5)
  doc.setDrawColor('#FFC93C'); doc.setLineWidth(0.8); doc.line(9, 26, 141, 26); doc.setLineWidth(0.5)

  doc.setFontSize(7); doc.text('LIVE PERFORMANCE', 9, 33)
  doc.setFont('helvetica', 'bold'); doc.setFontSize(19); doc.setTextColor('#E8434A')
  doc.text(doc.splitTextToSize(show.singer, 95).slice(0, 2), 9, 41)
  const d = fmtDate(show.show_date)
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor('#2A2F45')
  doc.text(`${d.full}   |   ${fmtTime(show.start_time)}`, 9, 52)
  doc.setFontSize(7); doc.setTextColor('#5E6370'); doc.text(`Valid on ${d.full} only. One entry per person.`, 9, 57)

  const col = (label, value, cx) => {
    doc.setFontSize(6.5); doc.setTextColor('#5E6370'); doc.text(label, cx, 64)
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor('#2A2F45'); doc.text(String(value), cx, 69, { maxWidth: 38 }); doc.setFont('helvetica', 'normal')
  }
  col('NAME', booking.name, 9); col('PEOPLE', booking.qty, 52); col('PAID', 'Rs. ' + booking.amount, 70)
  doc.setFontSize(6); doc.setTextColor('#5E6370'); doc.text(BRAND.address, 9, 73.5, { maxWidth: 95 })
  doc.setTextColor('#2A8FC4'); doc.textWithLink('Open location in Google Maps', 9, 76.5, { url: BRAND.mapUrl })
  if (stamp) { const [w, h] = fit(stamp, 40, 13); doc.addImage(stamp.url, stamp.fmt, 142 - w, 56 - h / 2 - 2, w, h); doc.setFontSize(5.5); doc.setTextColor('#5E6370'); doc.text('Digital stamp', 142 - w / 2, 56 + h / 2 + 1, { align: 'center' }) }

  doc.setFillColor('#FFFFFF'); doc.roundedRect(158, 10, 34, 34, 2, 2, 'F'); doc.addImage(qr, 'PNG', 159, 11, 32, 32)
  doc.setTextColor('#FFF1BF'); doc.setFont('courier', 'bold'); doc.setFontSize(11); doc.text(booking.code, 175, 52, { align: 'center' })
  doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor('#FFFFFF'); doc.text(`ADMIT ${booking.qty}`, 175, 61, { align: 'center' })
  doc.setFont('helvetica', 'normal'); doc.setFontSize(6); doc.setTextColor('#FFFFFF'); doc.text('Show this QR at the gate.\nValid for the date shown only.', 175, 68, { align: 'center' })
  doc.save(`ticket-${booking.code}.pdf`)
}
