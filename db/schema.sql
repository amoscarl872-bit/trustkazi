-- TrustKazi database schema (PostgreSQL on Supabase).
-- Documentation of the design. Contains no secrets and no real data.

-- ============ opportunities (public read-only) ============
create table opportunities (
  id bigint generated always as identity primary key,
  title text not null,
  organization text not null,
  type text not null
    check (type in ('job','internship','scholarship','gig','grant')),
  country text not null,
  city text not null default '',
  remote boolean not null default false,
  deadline date not null,
  description text not null,
  apply_url text not null check (apply_url like 'https://%'),
  source text not null,
  verified boolean not null default false,
  posted_at date not null default current_date,
  created_at timestamptz not null default now(),
  constraint opportunities_apply_url_unique unique (apply_url)
);

alter table opportunities enable row level security;

grant select on opportunities to anon, authenticated;

create policy "Public can read opportunities"
  on opportunities for select
  to anon, authenticated
  using (true);

-- ============ reports (public can submit, only admins can read/review) ============
create table reports (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  report_type text not null
    check (report_type in ('fake-job','advance-fee','phishing','fake-scholarship','impersonation','other')),
  offer_text text not null
    check (char_length(offer_text) between 20 and 5000),
  contact_hint text
    check (contact_hint is null or char_length(contact_hint) <= 200),
  client_score smallint
    check (client_score between 0 and 100),
  status text not null default 'pending'
    check (status in ('pending','confirmed','rejected')),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users (id)
);

alter table reports enable row level security;

-- Visitors may only fill these four columns.
grant insert (report_type, offer_text, contact_hint, client_score)
  on reports to anon, authenticated;

create policy "Anyone can submit a pending report"
  on reports for insert
  to anon, authenticated
  with check (status = 'pending' and reviewed_at is null and reviewed_by is null);

-- ============ admins ============
create table admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table admins enable row level security;

grant select on admins to authenticated;

create policy "Admins can see their own admin row"
  on admins for select
  to authenticated
  using (user_id = (select auth.uid()));

-- Admins can read reports and change only the review columns.
grant select on reports to authenticated;
grant update (status, reviewed_at, reviewed_by) on reports to authenticated;

create policy "Admins can read reports"
  on reports for select
  to authenticated
  using (exists (select 1 from admins where admins.user_id = (select auth.uid())));

create policy "Admins can review reports"
  on reports for update
  to authenticated
  using (exists (select 1 from admins where admins.user_id = (select auth.uid())))
  with check (
    exists (select 1 from admins where admins.user_id = (select auth.uid()))
    and (
      (status = 'pending' and reviewed_by is null and reviewed_at is null)
      or
      (status in ('confirmed', 'rejected')
        and reviewed_by = (select auth.uid())
        and reviewed_at is not null)
    )
  );

-- To make someone an admin (run manually, never commit a real email):
-- insert into admins (user_id)
--   select id from auth.users where email = 'YOUR_EMAIL_HERE';