alter table public.platform_settings
  add column if not exists production_export_kes numeric(10,2) not null default 350,
  add column if not exists production_pass_7d_kes numeric(10,2) not null default 150,
  add column if not exists production_pass_30d_kes numeric(10,2) not null default 399,
  add column if not exists production_pass_90d_kes numeric(10,2) not null default 899;

comment on column public.platform_settings.production_pass_7d_kes is 'Admin-controlled KES price for a 7-day Production pass.';
comment on column public.platform_settings.production_pass_30d_kes is 'Admin-controlled KES price for a 30-day Production pass.';
comment on column public.platform_settings.production_pass_90d_kes is 'Admin-controlled KES price for a 90-day Production pass.';

alter table public.project_workspaces
  drop constraint if exists project_workspaces_access_plan_check;

alter table public.project_workspaces
  add constraint project_workspaces_access_plan_check
  check (access_plan in ('sandbox_free', 'production_export', 'production_pass', 'legacy'));

comment on column public.project_workspaces.access_plan is
  'Sandbox is free. production_export is a permanent one-time document export entitlement.';
