-- Server-enforced quotas for expensive Sandbox generation calls.
create table if not exists public.studio_build_usage (
  student_id uuid not null references public.profiles(id) on delete cascade,
  full_builds integer not null default 0 check (full_builds >= 0),
  chapter_builds integer not null default 0 check (chapter_builds >= 0),
  chapter_usage_date date not null default current_date,
  research_builds integer not null default 0 check (research_builds >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (student_id)
);

create index if not exists idx_studio_build_usage_student_date
  on public.studio_build_usage(student_id);

alter table public.studio_build_usage enable row level security;

drop policy if exists "students read own build usage" on public.studio_build_usage;
create policy "students read own build usage" on public.studio_build_usage
  for select using (student_id = auth.uid() or is_admin());

-- Atomic quota consumption. Only the service role should call this function.
create or replace function public.consume_studio_build_quota(
  p_workspace_id uuid,
  p_student_id uuid,
  p_build_kind text,
  p_full_limit integer default 1,
  p_chapter_limit integer default 3,
  p_research_limit integer default 1
)
returns table(allowed boolean, used integer, quota integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  owner_id uuid;
  current_used integer;
  current_quota integer;
begin
  select student_id into owner_id
  from public.project_workspaces
  where id = p_workspace_id;

  if owner_id is null or owner_id <> p_student_id then
    return query select false, 0, 0;
    return;
  end if;

  if p_build_kind = 'full' then
    current_quota := greatest(1, p_full_limit);
  elsif p_build_kind = 'chapter' then
    current_quota := greatest(1, p_chapter_limit);
  elsif p_build_kind = 'research' then
    current_quota := greatest(1, p_research_limit);
  else
    return query select false, 0, 0;
    return;
  end if;

  insert into public.studio_build_usage (student_id)
  values (p_student_id)
  on conflict (student_id) do nothing;

  select case p_build_kind
      when 'full' then full_builds
      when 'research' then research_builds
      when 'chapter' then case when chapter_usage_date = current_date then chapter_builds else 0 end
      else 0
    end
    into current_used
  from public.studio_build_usage
  where student_id = p_student_id
  for update;

  if current_used >= current_quota then
    return query select false, current_used, current_quota;
    return;
  end if;

  update public.studio_build_usage
  set full_builds = case when p_build_kind = 'full' then full_builds + 1 else full_builds end,
      chapter_builds = case
        when p_build_kind <> 'chapter' then chapter_builds
        when chapter_usage_date = current_date then chapter_builds + 1
        else 1
      end,
      chapter_usage_date = case when p_build_kind = 'chapter' then current_date else chapter_usage_date end,
      research_builds = case when p_build_kind = 'research' then research_builds + 1 else research_builds end,
      updated_at = now()
  where student_id = p_student_id;

  return query select true, current_used + 1, current_quota;
end;
$$;

revoke all on function public.consume_studio_build_quota(uuid, uuid, text, integer, integer, integer) from public;
grant execute on function public.consume_studio_build_quota(uuid, uuid, text, integer, integer, integer) to service_role;
