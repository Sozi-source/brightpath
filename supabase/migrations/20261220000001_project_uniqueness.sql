-- Student evidence packets and cohort-level project uniqueness review.
alter table public.project_workspaces
  add column if not exists student_evidence jsonb not null default '{}'::jsonb,
  add column if not exists project_fingerprint text,
  add column if not exists uniqueness_status text not null default 'unreviewed',
  add column if not exists uniqueness_score numeric,
  add column if not exists uniqueness_matches jsonb not null default '[]'::jsonb;

alter table public.project_workspaces
  drop constraint if exists project_workspaces_uniqueness_status_check;

alter table public.project_workspaces
  add constraint project_workspaces_uniqueness_status_check
  check (uniqueness_status in ('unreviewed', 'clear', 'review', 'blocked'));

create index if not exists idx_project_workspaces_fingerprint
  on public.project_workspaces (project_fingerprint);

create index if not exists idx_project_workspaces_uniqueness_status
  on public.project_workspaces (uniqueness_status);
