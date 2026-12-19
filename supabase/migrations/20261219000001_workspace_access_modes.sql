-- Separate practice workspaces from paid or institution-managed delivery workspaces.
alter table public.project_workspaces
  add column if not exists workspace_mode text,
  add column if not exists access_plan text,
  add column if not exists access_expires_at timestamptz;

-- Existing approved/submitted workspaces are preserved as legacy production workspaces.
update public.project_workspaces
set
  workspace_mode = coalesce(workspace_mode, case
    when status in ('approved', 'submitted', 'closed') then 'production'
    else 'sandbox'
  end),
  access_plan = coalesce(access_plan, case
    when status in ('approved', 'submitted', 'closed') then 'legacy'
    else 'sandbox_free'
  end)
where workspace_mode is null or access_plan is null;

alter table public.project_workspaces
  alter column workspace_mode set default 'sandbox',
  alter column workspace_mode set not null,
  alter column access_plan set default 'sandbox_free',
  alter column access_plan set not null;

alter table public.project_workspaces
  drop constraint if exists project_workspaces_workspace_mode_check,
  drop constraint if exists project_workspaces_access_plan_check;

alter table public.project_workspaces
  add constraint project_workspaces_workspace_mode_check
    check (workspace_mode in ('sandbox', 'production', 'enterprise')),
  add constraint project_workspaces_access_plan_check
    check (access_plan in ('sandbox_free', 'production_pass', 'enterprise', 'legacy'));

create index if not exists idx_project_workspaces_mode
  on public.project_workspaces (student_id, workspace_mode, updated_at desc);

comment on column public.project_workspaces.workspace_mode is
  'Student workspace boundary: sandbox practice, production deliverable, or enterprise institution-managed.';
comment on column public.project_workspaces.access_plan is
  'Access entitlement attached to the workspace. Production and enterprise plans are provisioned separately.';
comment on column public.project_workspaces.access_expires_at is
  'Optional end time for a fixed-term production or enterprise access pass.';
