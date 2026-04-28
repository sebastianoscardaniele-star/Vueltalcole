create table if not exists publications (
  id text primary key,
  title text,
  description text,
  grade text,
  subject text,
  condition text,
  price numeric,
  location text,
  seller text,
  contact text,
  images jsonb default '[]'::jsonb,
  created_at timestamp,
  status text default 'pending',
  rating_sum numeric default 0,
  rating_count numeric default 0,
  reviews jsonb default '[]'::jsonb
);

alter table publications enable row level security;

drop policy if exists "public read" on publications;
drop policy if exists "public insert" on publications;
drop policy if exists "public update" on publications;
drop policy if exists "public delete" on publications;

create policy "public read"
on publications for select
to anon
using (true);

create policy "public insert"
on publications for insert
to anon
with check (true);

create policy "public update"
on publications for update
to anon
using (true)
with check (true);

create policy "public delete"
on publications for delete
to anon
using (true);
