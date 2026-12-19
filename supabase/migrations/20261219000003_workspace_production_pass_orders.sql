-- Payment ledger for time-based Production workspace access.
create table if not exists public.workspace_access_orders (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.project_workspaces(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  access_mode text not null default 'production',
  pass_days integer not null check (pass_days in (7, 30, 90)),
  amount_kes numeric(10,2) not null check (amount_kes >= 0),
  payment_method text not null default 'paystack',
  payment_reference text not null unique,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_workspace_access_orders_student
  on public.workspace_access_orders(student_id, created_at desc);
create index if not exists idx_workspace_access_orders_workspace
  on public.workspace_access_orders(workspace_id, created_at desc);

alter table public.workspace_access_orders enable row level security;

drop policy if exists "own workspace access orders" on public.workspace_access_orders;
create policy "own workspace access orders" on public.workspace_access_orders
  for select using (student_id = auth.uid() or is_admin());

comment on table public.workspace_access_orders is
  'Verified payment ledger for fixed-term Production workspace passes.';
