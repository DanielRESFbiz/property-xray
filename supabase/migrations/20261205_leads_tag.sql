-- Farm lists: group saved properties by a tag (e.g. "Westchester farm Dec 2026").
alter table public.leads add column if not exists tag text;
create index if not exists leads_tag_idx on public.leads(tag);
create index if not exists mailings_folio_idx on public.mailings(folio, created_at desc);
