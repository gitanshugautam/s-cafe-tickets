-- =====================================================================
-- THE S CAFE ticket system: database setup.
-- Supabase dashboard -> SQL Editor -> New query -> paste ALL of this -> Run (once).
-- =====================================================================

-- TABLE 1: shows = one row per night (date, singer, price, seats)
create table if not exists shows (
  id bigint generated always as identity primary key,
  show_date date not null,
  start_time time not null default '19:00',
  singer text not null,
  price int not null default 250,
  capacity int not null default 30,
  active boolean not null default true       -- false = hidden from website
);

-- TABLE 2: bookings = one row per customer booking
create table if not exists bookings (
  id bigint generated always as identity primary key,
  code text unique not null,                  -- ticket code printed in the QR
  show_id bigint not null references shows(id),
  name text not null,
  phone text not null,
  email text default '',
  qty int not null check (qty > 0),           -- number of people
  amount int not null,
  status text not null default 'pending' check (status in ('pending','paid','rejected')),
  proof_path text,                            -- where the payment screenshot is stored (Storage)
  checked_in boolean not null default false,  -- true after scanned at the gate
  checked_in_at timestamptz,
  created_at timestamptz not null default now(),
  deleted_at timestamptz                      -- set when admin "deletes" an entry (record is kept, seats are freed)
);
alter table bookings add column if not exists deleted_at timestamptz;

-- TABLE 3: settings = one row: UPI ID for the payment QR, phone number
create table if not exists settings (
  id int primary key default 1 check (id = 1),
  upi_id text default '',
  upi_name text default '',
  phone text default ''
);
insert into settings (id) values (1) on conflict do nothing;

-- Starting lineup: 25 Dec to 1 Jan, Rs 250, 30 seats (change from Admin > Shows)
insert into shows (show_date, singer, price, capacity)
select d::date, 'Singer Name', 250, 30
from generate_series('2026-12-25'::date, '2027-01-01'::date, '1 day') d
where not exists (select 1 from shows);

-- A seat counts as taken if: paid, OR waiting for approval with a screenshot,
-- OR unpaid but booked in the last 30 minutes.
create or replace view shows_public as
select s.id, s.show_date, s.start_time, s.singer, s.price, s.capacity,
  coalesce((select sum(b.qty) from bookings b where b.show_id = s.id and b.deleted_at is null and
    (b.status = 'paid' or (b.status = 'pending' and (b.proof_path is not null or b.created_at > now() - interval '30 minutes')))), 0)::int as taken
from shows s where s.active;

create or replace function gen_code() returns text language plpgsql as $$
declare chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; res text := 'NY'; i int;
begin
  for i in 1..8 loop res := res || substr(chars, 1 + floor(random() * 32)::int, 1); end loop;
  return res;
end $$;

-- Customer creates a booking. Checks seats are free (locks the row so two people can't take the last seat).
create or replace function create_booking(p_show bigint, p_name text, p_phone text, p_email text, p_qty int)
returns json language plpgsql security definer set search_path = public as $$
declare s shows; taken int; b bookings;
begin
  if p_qty < 1 or p_qty > 10 then raise exception 'Invalid number of tickets'; end if;
  if length(trim(p_name)) < 2 or length(trim(p_phone)) < 10 then raise exception 'Name and phone are required'; end if;
  select * into s from shows where id = p_show and active for update;
  if not found then raise exception 'Show not available'; end if;
  select coalesce(sum(qty), 0) into taken from bookings where show_id = p_show and deleted_at is null and
    (status = 'paid' or (status = 'pending' and (proof_path is not null or created_at > now() - interval '30 minutes')));
  if taken + p_qty > s.capacity then
    raise exception '%', case when s.capacity - taken > 0 then 'Only ' || (s.capacity - taken) || ' seats left' else 'Sold out' end;
  end if;
  insert into bookings (code, show_id, name, phone, email, qty, amount)
  values (gen_code(), p_show, trim(p_name), trim(p_phone), trim(coalesce(p_email, '')), p_qty, s.price * p_qty)
  returning * into b;
  return row_to_json(b);
end $$;

-- Customer opens their ticket page using the code.
create or replace function get_booking(p_code text)
returns json language sql security definer set search_path = public as $$
  select json_build_object('booking', row_to_json(b),
    'show', json_build_object('show_date', s.show_date, 'start_time', s.start_time, 'singer', s.singer))
  from bookings b join shows s on s.id = b.show_id where b.code = upper(trim(p_code)) and b.deleted_at is null;
$$;

-- Customer enters mobile number -> gets only CONFIRMED (paid, not deleted) tickets of that number.
create or replace function find_tickets(p_phone text)
returns json language sql security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object(
    'booking', (to_jsonb(b) - 'proof_path' - 'email'),
    'show', json_build_object('show_date', s.show_date, 'start_time', s.start_time, 'singer', s.singer)
  ) order by s.show_date), '[]'::json)
  from bookings b join shows s on s.id = b.show_id
  where b.status = 'paid' and b.deleted_at is null
    and length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) >= 10
    and right(regexp_replace(b.phone, '\D', '', 'g'), 10) = right(regexp_replace(p_phone, '\D', '', 'g'), 10);
$$;

-- After uploading the screenshot, customer links it to the booking.
create or replace function submit_proof(p_code text, p_path text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_path not like upper(trim(p_code)) || '/%' then raise exception 'Invalid file'; end if;
  update bookings set proof_path = p_path where code = upper(trim(p_code)) and status = 'pending';
end $$;

-- ---------- SECURITY (Row Level Security) ----------
-- Public visitors can NOT read or edit tables directly. They only use the view/functions above.
-- Only a logged-in admin (Supabase Auth user) can read and change everything.
alter table shows enable row level security;
alter table bookings enable row level security;
alter table settings enable row level security;
create policy admin_all_shows on shows for all to authenticated using (true) with check (true);
create policy admin_all_bookings on bookings for all to authenticated using (true) with check (true);
create policy admin_all_settings on settings for all to authenticated using (true) with check (true);
create policy public_read_settings on settings for select to anon using (true);

grant select on shows_public to anon, authenticated;
grant execute on function create_booking(bigint, text, text, text, int) to anon, authenticated;
grant execute on function get_booking(text) to anon, authenticated;
grant execute on function find_tickets(text) to anon, authenticated;
grant execute on function submit_proof(text, text) to anon, authenticated;

-- ---------- STORAGE: private folder for payment screenshots ----------
-- Customers can only UPLOAD (max 5 MB, images only). Only the admin can VIEW them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-proofs', 'payment-proofs', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy proofs_upload on storage.objects for insert to anon, authenticated with check (bucket_id = 'payment-proofs');
create policy proofs_admin_read on storage.objects for select to authenticated using (bucket_id = 'payment-proofs');
