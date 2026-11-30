-- Contact lookups (cached so we never pay twice for the same owner) and a mailing log.
create table if not exists public.contacts (
  folio text primary key,
  site_address text,
  owner_name text,
  persons jsonb not null default '[]'::jsonb,
  raw jsonb,
  fetched_at timestamptz not null default now()
);
create table if not exists public.mailings (
  id bigint generated always as identity primary key,
  folio text,
  template text not null,
  to_name text not null,
  to_address text not null,
  lob_id text,
  test_mode boolean not null,
  expected_delivery date,
  created_at timestamptz not null default now()
);
-- Only the edge function (service role) touches these tables.
alter table public.contacts enable row level security;
alter table public.mailings enable row level security;
