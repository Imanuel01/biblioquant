create table public.profiles (
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 full_name text not null default '' check (char_length(full_name)<=200),
 institution text not null default '' check (char_length(institution)<=300),
 created_at timestamptz not null default now()
);
create table public.projects (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 title text not null default '' check (char_length(title)<=500),
 question text not null default '' check (char_length(question)<=12000),
 payload jsonb not null default '{"sources":[],"concepts":[],"searchesConfirmed":false,"records":[],"importedFiles":[],"aiLog":[],"hitCounts":{}}'::jsonb,
 current_step smallint not null default 0 check (current_step between 0 and 4),
 furthest_step smallint not null default 0 check (furthest_step between current_step and 4),
 revision bigint not null default 0 check (revision>=0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint project_payload_shape check (jsonb_typeof(payload)='object' and payload ?& array['sources','concepts','searchesConfirmed','records','importedFiles','aiLog','hitCounts'] and jsonb_typeof(payload->'sources')='array' and jsonb_typeof(payload->'concepts')='array' and jsonb_typeof(payload->'searchesConfirmed')='boolean' and jsonb_typeof(payload->'records')='array' and jsonb_typeof(payload->'importedFiles')='array' and jsonb_typeof(payload->'aiLog')='array' and jsonb_typeof(payload->'hitCounts')='object' and not (payload ?| array['title','question']))
);
create index projects_owner_updated_idx on public.projects(user_id,updated_at desc);
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
revoke all on public.profiles, public.projects from public, anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
create policy profiles_select on public.profiles for select to authenticated using ((select auth.uid())=user_id);
create policy profiles_insert on public.profiles for insert to authenticated with check ((select auth.uid())=user_id);
create policy profiles_update on public.profiles for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy projects_select on public.projects for select to authenticated using ((select auth.uid())=user_id);
create policy projects_insert on public.projects for insert to authenticated with check ((select auth.uid())=user_id);
create policy projects_update on public.projects for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy projects_delete on public.projects for delete to authenticated using ((select auth.uid())=user_id);
