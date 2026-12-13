// ====== EDIT THIS FILE to change restaurant name, texts and image paths ======
export const BRAND = {
  name: 'The S Cafe',                       // shown in header and on the ticket
  eventTitle: 'New Year Live Nights',
  tagline: 'Live singers every night from 25 December to 1 January. Book your seat and ring in the new year with us.',
  address: 'The S Cafe, Link Road, Ghumarwin, Himachal Pradesh 174021',
  mapUrl: 'https://maps.app.goo.gl/7xoG1UpJGtBcr8Cj9',   // Google Maps link of the cafe
  mapEmbed: 'https://www.google.com/maps?q=CPJ7%2BCHF%20Ghumarwin%20Himachal%20Pradesh&output=embed',
  phone: '+91 93175 62167',                // shown on the website. Can also be changed from Admin > Settings
  whatsapp: '919317562167',                // WhatsApp number: country code + number, no + or spaces
  whatsappText: 'Hello, I have a query about the New Year Live Nights tickets at The S Cafe.',
  logo: '/brand/logo.png',                 // <- replace this file with the client's logo (keep the name)
  stamp: '/brand/stamp.png',               // <- restaurant stamp (PNG, transparent background best)
  photos: ['/photos/1.jpg', '/photos/2.jpg', '/photos/3.jpg', '/photos/4.jpg'], // <- restaurant photos (1 = big photo on top)
  maxPerBooking: 10,
  holdMinutes: 30, // unpaid booking holds the seats for this long (keep same as supabase/schema.sql)
}
