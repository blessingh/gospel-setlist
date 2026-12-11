-- App admins can list every church (not only memberships they belong to).
drop policy if exists gs_orgs_select_app_admin on public.gs_organizations;
create policy gs_orgs_select_app_admin on public.gs_organizations
  for select to authenticated
  using (public.gs_is_app_admin());