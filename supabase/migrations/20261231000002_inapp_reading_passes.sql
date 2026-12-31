-- In-app reading passes (single resource & full notes/past-papers pass)
alter table public.platform_settings
  add column if not exists single_note_read_kes numeric(10,2) not null default 10,
  add column if not exists full_notes_read_kes numeric(10,2) not null default 50,
  add column if not exists read_pass_hours integer not null default 24;

create table if not exists public.reading_passes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  scope text not null check (scope in ('single', 'all_notes')),
  project_id uuid references public.projects(id) on delete cascade,
  amount_kes numeric(10,2) not null check (amount_kes >= 0),
  wallet_applied_kes numeric(10,2) not null default 0 check (wallet_applied_kes >= 0),
  duration_hours integer not null default 24 check (duration_hours > 0),
  payment_method text not null default 'mpesa_stk',
  payment_reference text unique not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  paid_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  constraint reading_passes_scope_project_check check (
    (scope = 'single' and project_id is not null) or (scope = 'all_notes')
  )
);

create index if not exists reading_passes_active_idx
  on public.reading_passes (student_id, status, expires_at desc);

create index if not exists reading_passes_project_idx
  on public.reading_passes (student_id, project_id, status, expires_at desc);

alter table public.reading_passes enable row level security;

drop policy if exists "reading_passes_select_own" on public.reading_passes;
create policy "reading_passes_select_own" on public.reading_passes
  for select using (student_id = auth.uid() or public.is_admin());
