-- AM OS: una sola tabla de documentos por usuario. Cada persona solo ve y cambia lo suyo.
create table if not exists public.am_docs (
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  coleccion text not null,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (owner, coleccion, id)
);
alter table public.am_docs enable row level security;
drop policy if exists "am_docs solo su dueño" on public.am_docs;
create policy "am_docs solo su dueño" on public.am_docs for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
alter publication supabase_realtime add table public.am_docs;
