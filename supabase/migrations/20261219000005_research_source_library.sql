-- Governed research source library for the in-app Research Desk.
create table if not exists public.research_sources (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.project_workspaces(id) on delete cascade,
  institution_id uuid references public.institutions(id) on delete set null,
  uploaded_by uuid not null references public.profiles(id) on delete cascade,
  reviewed_by uuid references public.profiles(id) on delete set null,
  scope text not null default 'workspace' check (scope in ('global', 'workspace')),
  origin text not null check (origin in ('admin', 'supervisor', 'student')),
  status text not null default 'pending_review' check (status in ('pending_review', 'verified', 'rejected')),
  extraction_status text not null default 'pending' check (extraction_status in ('pending', 'ready', 'failed')),
  title text not null,
  file_name text not null,
  storage_path text not null unique,
  mime_type text not null default 'application/pdf',
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 20971520),
  page_count integer check (page_count is null or page_count between 1 and 300),
  extracted_text text,
  extraction_error text,
  review_note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint research_sources_scope_target_check check (
    (scope = 'global' and workspace_id is null)
    or (scope = 'workspace' and workspace_id is not null)
  )
);

create index if not exists idx_research_sources_workspace
  on public.research_sources(workspace_id, created_at desc);
create index if not exists idx_research_sources_global
  on public.research_sources(scope, status, created_at desc);

create table if not exists public.research_source_chunks (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.research_sources(id) on delete cascade,
  chunk_index integer not null check (chunk_index >= 0),
  page_number integer check (page_number is null or page_number > 0),
  content text not null,
  created_at timestamptz not null default now(),
  unique (source_id, chunk_index)
);

create index if not exists idx_research_source_chunks_source
  on public.research_source_chunks(source_id, chunk_index);

alter table public.research_sources enable row level security;
alter table public.research_source_chunks enable row level security;

drop policy if exists "research sources select" on public.research_sources;
create policy "research sources select" on public.research_sources for select using (
  (scope = 'global' and status = 'verified')
  or uploaded_by = auth.uid()
  or is_admin()
  or exists (
    select 1 from project_workspaces w
    where w.id = workspace_id
      and (w.student_id = auth.uid() or w.supervisor_id = auth.uid())
  )
);

drop policy if exists "research sources insert" on public.research_sources;
create policy "research sources insert" on public.research_sources for insert with check (
  uploaded_by = auth.uid()
  and (
    (scope = 'global' and is_admin())
    or (scope = 'workspace' and exists (
      select 1 from project_workspaces w
      where w.id = workspace_id
        and (w.student_id = auth.uid() or w.supervisor_id = auth.uid() or is_admin())
    ))
  )
);

drop policy if exists "research sources update" on public.research_sources;
create policy "research sources update" on public.research_sources for update using (
  is_admin()
  or uploaded_by = auth.uid()
  or exists (
    select 1 from project_workspaces w
    where w.id = workspace_id and w.supervisor_id = auth.uid()
  )
) with check (true);

drop policy if exists "research sources delete" on public.research_sources;
create policy "research sources delete" on public.research_sources for delete using (
  is_admin() or uploaded_by = auth.uid()
);

drop policy if exists "research chunks select" on public.research_source_chunks;
create policy "research chunks select" on public.research_source_chunks for select using (
  exists (
    select 1 from research_sources s
    where s.id = source_id
      and (
        (s.scope = 'global' and s.status = 'verified')
        or s.uploaded_by = auth.uid()
        or is_admin()
        or exists (
          select 1 from project_workspaces w
          where w.id = s.workspace_id
            and (w.student_id = auth.uid() or w.supervisor_id = auth.uid())
        )
      )
  )
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('research-sources', 'research-sources', false, 20971520, array['application/pdf']::text[])
on conflict (id) do update set public = false, file_size_limit = 20971520, allowed_mime_types = array['application/pdf']::text[];

drop policy if exists "research source objects select" on storage.objects;
create policy "research source objects select" on storage.objects for select using (
  bucket_id = 'research-sources' and (
    auth.uid() is not null and (
      exists (select 1 from public.research_sources s where s.storage_path = name and (s.uploaded_by = auth.uid() or s.status = 'verified' or is_admin()))
      or exists (
        select 1 from public.research_sources s
        join public.project_workspaces w on w.id = s.workspace_id
        where s.storage_path = name and (w.student_id = auth.uid() or w.supervisor_id = auth.uid())
      )
    )
  )
);

drop policy if exists "research source objects insert" on storage.objects;
create policy "research source objects insert" on storage.objects for insert with check (
  bucket_id = 'research-sources' and auth.uid() is not null
);

drop policy if exists "research source objects delete" on storage.objects;
create policy "research source objects delete" on storage.objects for delete using (
  bucket_id = 'research-sources' and (
    owner_id = auth.uid()::text or is_admin()
  )
);

comment on table public.research_sources is
  'Private institutional and workspace PDF references with explicit verification status.';
