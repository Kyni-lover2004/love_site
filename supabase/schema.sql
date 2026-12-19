-- Запусти этот SQL один раз в Supabase -> SQL Editor
create table if not exists public.kira_store (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.kira_store enable row level security;

-- Серверные роуты Next.js ходят через SERVICE_ROLE_KEY (он обходит RLS автоматически).
-- Если используешь только ANON_KEY, раскомментируй политику ниже:
-- create policy "allow_all_kira_store" on public.kira_store for all using (true) with check (true);
