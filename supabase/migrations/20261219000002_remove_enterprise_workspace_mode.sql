-- Retire the institution/enterprise environment. Existing records are preserved as Production.
update public.project_workspaces
set
  workspace_mode = 'production',
  access_plan = case when access_plan = 'enterprise' then 'production_pass' else access_plan end
where workspace_mode = 'enterprise' or access_plan = 'enterprise';

alter table public.project_workspaces
  drop constraint if exists project_workspaces_workspace_mode_check,
  drop constraint if exists project_workspaces_access_plan_check;

alter table public.project_workspaces
  add constraint project_workspaces_workspace_mode_check
    check (workspace_mode in ('sandbox', 'production')),
  add constraint project_workspaces_access_plan_check
    check (access_plan in ('sandbox_free', 'production_pass', 'legacy'));
