-- Keep generated manuscript text private until the workspace has a paid access entitlement.
-- Server actions/pages use the service role after authenticating the user, so they can
-- still generate and render safe previews without exposing raw text to the browser API.
create or replace function public.can_read_workspace_content(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.project_workspaces w
    where w.id = p_workspace_id
      and (
        w.supervisor_id = auth.uid()
        or public.is_admin()
        or w.access_plan in ('production_export', 'legacy')
        or (
          w.access_plan = 'production_pass'
          and w.access_expires_at is not null
          and w.access_expires_at > now()
        )
        or coalesce(w.business_plan_specs->>'export_unlocked', '') = 'true'
      )
  );
$$;

revoke all on function public.can_read_workspace_content(uuid) from public;
grant execute on function public.can_read_workspace_content(uuid) to authenticated, service_role;

drop policy if exists "sections select" on public.workspace_sections;
create policy "sections select" on public.workspace_sections for select using (
  public.can_read_workspace_content(workspace_id)
  or exists (
    select 1
    from public.project_workspaces w
    where w.id = workspace_id
      and (w.supervisor_id = auth.uid() or public.is_admin())
  )
);

drop policy if exists "versions select" on public.section_versions;
create policy "versions select" on public.section_versions for select using (
  exists (
    select 1
    from public.workspace_sections s
    join public.project_workspaces w on w.id = s.workspace_id
    where s.id = section_id
      and (
        public.can_read_workspace_content(w.id)
        or w.supervisor_id = auth.uid()
        or public.is_admin()
      )
  )
);
