-- =====================================================================
-- UPDATE v2 (run ONCE if your Supabase database is already set up with the old schema.sql)
-- Adds: soft delete (deleted_at) + "download ticket by mobile number".
-- Supabase -> SQL Editor -> New query -> paste ALL -> Run.
-- (New project? Skip this file, schema.sql already has everything.)
-- =====================================================================
alter table bookings add column if not exists deleted_at timestamptz;

create or replace view shows_public as
select s.id, s.show_date, s.start_time, s.singer, s.price, s.capacity,
  coalesce((select sum(b.qty) from bookings b where b.show_id = s.id and b.deleted_at is null and
    (b.status = 'paid' or (b.status = 'pending' and (b.proof_path is not null or b.created_at > now() - interval '30 minutes')))), 0)::int as taken
from shows s where s.active;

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

create or replace function get_booking(p_code text)
returns json language sql security definer set search_path = public as $$
  select json_build_object('booking', row_to_json(b),
    'show', json_build_object('show_date', s.show_date, 'start_time', s.start_time, 'singer', s.singer))
  from bookings b join shows s on s.id = b.show_id where b.code = upper(trim(p_code)) and b.deleted_at is null;
$$;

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
grant execute on function find_tickets(text) to anon, authenticated;
