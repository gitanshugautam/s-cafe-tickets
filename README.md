# The S Cafe: New Year Live Nights ticket system

Online booking, UPI QR payment with screenshot upload, admin approval, PDF ticket with QR + digital stamp, admin panel, gate scanner.
Stack: React + Vite + Tailwind (website) + Supabase (database, admin login, screenshot storage).

---------------------------------------------------------------
## 1. Computer par chalana (test mode, koi setup nahi)
```
npm install
npm run dev
```
`http://localhost:5173` kholo. Test mode me sample bookings pehle se bhari hoti hain taaki client ko admin panel bhara hua dikhe. Data sirf us browser me rehta hai.
(Reset karna ho to browser me site data / localStorage clear kar do.)

## 2. Admin panel kaise khulega
Address ke aage `/admin` likho:
- computer par: `http://localhost:5173/admin`
- live site par: `https://aapki-site.com/admin`
Website ke footer me bhi chhota "Staff login" link hai.
- Test mode password: `admin123`
- Live site par: Supabase me jo email + password banaoge wahi.
Client ko wahi link + login de do. Wo sirf **Overview** dekh sakta hai (kitni bikin, kitni bachi, total revenue).

## 3. Customer ka poora process (ticket kaise banta hai)
1. Customer raat chunta hai, naam + mobile deta hai.
2. Payment page par UPI QR aata hai, wo pay karta hai.
3. Payment ka **screenshot upload** karta hai.
4. Admin panel > **Bookings** > "Needs approval" me us booking par screenshot dikhta hai.
5. Admin screenshot dekhta hai aur apne bank/UPI app me paisa aaya ya nahi check karta hai, phir **Approve** dabata hai.
6. Customer ka page apne aap (15 second me) ticket dikha deta hai: QR + **Download PDF ticket**.
7. Admin chahe to "Send on WhatsApp" se customer ko ticket ka link bhej sakta hai.
8. Gate par Admin > **Scan** se QR scan hota hai, "Admit" dabate hi entry ho jati hai. Dobara scan karne par "Already used".

**Screenshot kahan save hota hai?** Supabase Storage ke private folder `payment-proofs` me. Customer sirf upload kar sakta hai, dekh nahi sakta. Sirf admin login ke baad Bookings me dikhta hai. Phone ke screenshot ko site chhota (~100-200 KB) karke bhejti hai, to free storage (1 GB) kaafi hai.

**Payment QR kahan se aata hai?** Site khud banati hai. Admin > **Settings** me jo **UPI ID** daaloge, usi se `upi://pay?pa=UPI-ID&am=amount` link banta hai aur uska QR dikhta hai (amount pehle se bhara hota hai). Test mode me `demo@upi` hai (nakli), live karne se pehle asli UPI ID zaroor daalo.

## 3b. Naye features
- **Delete entry (record safe):** Admin > Bookings > kisi bhi entry par **Delete**. Entry list se hat jati hai aur seats free ho jati hain, par record **Deleted** filter me hamesha rehta hai, wahan se **Restore** bhi hota hai. Deleted ticket gate par scan karne par invalid dikhta hai.
- **Ticket download (admin):** Paid booking par **Download ticket**. Counter sale banate hi ticket download ka button aa jata hai.
- **Ticket download (customer):** Home page > "Download your ticket" me booking wala mobile number daalo. Sirf payment confirm hui bookings dikhti hain.
- **WhatsApp button:** neeche right me, number `src/config.js` ke `whatsapp` me.

## 4. Photos, logo, stamp
| Kya | File |
|---|---|
| Logo | `public/brand/logo.png` |
| Stamp (transparent PNG) | `public/brand/stamp.png` (ticket par "Digital stamp" likh kar aata hai) |
| Photos | `public/photos/1.jpg` (upar badi photo), `2.jpg`, `3.jpg`, `4.jpg` |
| Naam, address, phone, tagline | `src/config.js` (address abhi placeholder hai, asli address daal do) |

Cafe ka address/map link/WhatsApp number `src/config.js` me hai.
Singer, date, time, price, seats: Admin > **Shows** se (code nahi badalna). Abhi har raat 30 seats, Rs. 250, ek ticket sirf ek din ke liye.

---------------------------------------------------------------
## 5. Supabase kya hai aur kya kya likha hai (aasan bhasha me)
Website sirf dikhne wali cheez hai. Booking, seats, login aur screenshots yaad rakhne ke liye ek server chahiye. **Supabase** wo server hai (free plan). Isme 3 cheezein use hoti hain:
- **Database**: tables me data (shows, bookings, settings).
- **Auth**: admin ka email/password login.
- **Storage**: payment screenshots.

### `supabase/schema.sql` me kya hai
- `shows` table: har raat (date, singer, price, seats, hide/show).
- `bookings` table: har booking (naam, phone, kitne log, amount, status pending/paid/rejected, screenshot ka path, gate par entry hui ya nahi).
- `settings` table: UPI ID, UPI name, phone.
- `shows_public` view: website ko dikhane ke liye "kitni seats bhar gayi" (customer sirf yahi padh sakta hai).
- `create_booking`, `get_booking`, `submit_proof` functions: customer ke teen kaam. Seats oversell na ho isliye `create_booking` seat check karke lock lagata hai.
- **Row Level Security (RLS) policies**: customer tables ko seedha chhoo nahi sakta, sirf upar ke functions use kar sakta hai. Poora data sirf logged-in admin dekh/badal sakta hai.
- `payment-proofs` storage bucket: private, sirf images, max 5 MB, customer sirf upload, admin sirf view.

### `.env` me kya daalna hai
Do values:
- `VITE_SUPABASE_URL`: tumhare Supabase project ka address.
- `VITE_SUPABASE_ANON_KEY`: "anon public" key. Ye public key hai, website me chhupi nahi rehti, aur upar ki RLS policies ki wajah se safe hai.
Dono Supabase me **Project Settings > API** par milti hain.
**`service_role` key kabhi mat daalna** (na `.env` me, na GitHub par). Wo poori power wali secret key hai.
Dono khaali chhodo to site test mode me chalti hai.

### Setup ke steps
1. supabase.com par free account + New project (region India/Singapore, database password kahin likh lo).
2. Left menu **SQL Editor** > New query > `supabase/schema.sql` ka poora text paste > **Run**. (Ek hi baar chalana hai.)
3. **Authentication > Users > Add user**: admin ka email + password banao (client ke liye alag user bhi bana sakte ho).
4. **Authentication > Sign In / Providers**: "Allow new users to sign up" **band** karo (nahi to koi bhi admin ban sakta hai).
5. **Project Settings > API** se URL aur anon key copy karo.
6. Computer par `.env` file banao (`.env.example` copy karke), dono values paste karo, `npm run dev` chalao, `/admin` par apne email se login karke test booking karo.

## 6. GitHub + Vercel par live karna (poora process)

**Zaroori baat:** computer par jo chal raha hai wo *test mode* hai, data sirf us browser me rehta hai. Live site par customers ka data sabke liye same rahe, isliye **Supabase (section 5) pehle setup karna hai** aur uski 2 keys Vercel me daalni hain. Bina keys ke Vercel par bhi site test mode me chalegi (har phone par alag data), client ke liye wo sahi nahi.

### A. GitHub par bina `.env` ke code daalna
`.gitignore` me `.env` already hai, isliye `.env` kabhi upload nahi hoti. Sirf `.env.example` jati hai (usme asli keys nahi hain).
```
git init
git add .
git status          # check: list me ".env" nahi dikhni chahiye
git commit -m "S Cafe tickets"
git branch -M main
git remote add origin https://github.com/<username>/<repo-name>.git
git push -u origin main
```
(GitHub par pehle ek khaali **private** repository bana lo.)

### B. Vercel par deploy
1. vercel.com par GitHub se login > **Add New > Project** > apni repo **Import**.
2. Framework **Vite** apne aap detect hoga (Build: `npm run build`, Output: `dist`). Kuch badalna nahi.
3. Deploy dabane se **pehle** **Environment Variables** kholo aur ye 2 daalo:
   - `VITE_SUPABASE_URL` = Supabase > Project Settings > API > Project URL
   - `VITE_SUPABASE_ANON_KEY` = wahi page > `anon public` key
   (`service_role` key kabhi nahi.)
4. **Deploy** dabao. 1-2 minute me `xyz.vercel.app` link mil jata hai.
5. Agar key baad me badli ya bhool gaye the: Vercel > Project > Settings > Environment Variables me daalo, fir **Deployments > Redeploy** karo (keys build ke time padhi jati hain).
6. Supabase > Authentication > URL Configuration me **Site URL** me apna Vercel link daal do.
7. Test: ek booking karo, screenshot dalo, `/admin` se approve karo, ticket download karo, aur home page par "Download your ticket" me mobile number daal ke dekho.
8. Code badalna ho to bas `git add . && git commit -m "..." && git push`, Vercel apne aap dubara deploy kar deta hai.
9. Domain (optional): Vercel > Settings > Domains.

### C. Pehle se chal rahe Supabase me naye features (delete record + number se ticket)
Agar Supabase pehle hi purane `schema.sql` se bana chuka hai, to **ek baar** `supabase/update-v2.sql` ka poora text SQL Editor me paste karke Run karo. Naya project hai to sirf `schema.sql` kaafi hai.

## 7. Payment ke bare me
Abhi direct UPI hai: gateway commission zero, par approval manual hai. Hamesha approve karne se pehle bank/UPI app me amount check karo (nakli screenshot ho sakta hai). Baad me automatic payment chahiye to Razorpay/Cashfree jaisa gateway jod sakte hain (unki fee badalti rehti hai, signup se pehle current pricing dekh lena).

## Dhyan rakhne wali baatein
- Bina payment screenshot wali booking 30 minute seats rokti hai, uske baad seats chhoot jati hain. Screenshot dalne ke baad Approve/Reject tak seats ruki rehti hain.
- PDF me naam English letters me hi sahi dikhenge (Hindi font PDF me nahi hai).
- Ek booking ka ek QR hota hai jo utne logon ki entry ke liye hai.
- Customer ticket ka link yaad rakhe; admin WhatsApp se bhi bhej sakta hai.
