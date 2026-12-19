-- Запусти этот SQL один раз в Supabase -> SQL Editor
create table if not exists public.kira_store (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.kira_store enable row level security;

grant usage on schema public to service_role;
grant select, insert, update, delete on table public.kira_store to service_role;
