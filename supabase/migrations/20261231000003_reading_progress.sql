-- Cross-device reading progress and bookmarks for Web Study Reader
create table if not exists public.reading_progress (
  student_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  last_section_index integer not null default 0 check (last_section_index >= 0),
  visited_sections integer[] not null default '{}',
  bookmarked_sections integer[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (student_id, project_id)
);

create index if not exists reading_progress_student_idx
  on public.reading_progress (student_id, updated_at desc);

alter table public.reading_progress enable row level security;

drop policy if exists "reading_progress_select_own" on public.reading_progress;
create policy "reading_progress_select_own" on public.reading_progress
  for select using (student_id = auth.uid() or public.is_admin());

drop policy if exists "reading_progress_insert_own" on public.reading_progress;
create policy "reading_progress_insert_own" on public.reading_progress
  for insert with check (student_id = auth.uid());

drop policy if exists "reading_progress_update_own" on public.reading_progress;
create policy "reading_progress_update_own" on public.reading_progress
  for update using (student_id = auth.uid())
  with check (student_id = auth.uid());
