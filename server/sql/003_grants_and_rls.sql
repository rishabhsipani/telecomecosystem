-- Grant table & sequence permissions for Supabase roles (service_role, authenticated, anon)
grant usage on schema public to anon, authenticated, service_role;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

grant select on ecosystems, hotspots, components, component_features, component_specifications, categories, tags to anon, authenticated;

-- Ensure public can also read features and specs of published components
alter table component_features enable row level security;
alter table component_specifications enable row level security;

drop policy if exists "Public can read features of published components" on component_features;
create policy "Public can read features of published components"
  on component_features for select
  using (
    exists (
      select 1 from components c where c.id = component_features.component_id and c.status = 'published'
    )
  );

drop policy if exists "Public can read specs of published components" on component_specifications;
create policy "Public can read specs of published components"
  on component_specifications for select
  using (
    exists (
      select 1 from components c where c.id = component_specifications.component_id and c.status = 'published'
    )
  );
