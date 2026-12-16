-- Top Chrono : table du contenu modifiable depuis l'espace administration.
-- À coller une seule fois dans Supabase → SQL Editor → New query → Run.

create table if not exists public.site_content (
  id int primary key default 1,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint une_seule_ligne check (id = 1)
);

alter table public.site_content enable row level security;

drop policy if exists "lecture publique" on public.site_content;
drop policy if exists "ajout admin" on public.site_content;
drop policy if exists "modif admin" on public.site_content;

-- Tout le monde peut lire (le site affiche le contenu)
create policy "lecture publique" on public.site_content
  for select to anon, authenticated using (true);
-- Seul un compte connecté (l'administrateur) peut écrire
create policy "ajout admin" on public.site_content
  for insert to authenticated with check (id = 1);
create policy "modif admin" on public.site_content
  for update to authenticated using (id = 1) with check (id = 1);

grant select on public.site_content to anon, authenticated;
grant insert, update on public.site_content to authenticated;

insert into public.site_content (id, data) values (1, '{}'::jsonb)
on conflict (id) do nothing;
