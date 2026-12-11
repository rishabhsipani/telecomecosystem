-- Ecosystem Studio PostgreSQL Schema for Supabase
-- Run this in the Supabase SQL Editor or via psql.

create extension if not exists "pgcrypto";

-- 1. Roles & Permissions
create table if not exists roles (
  name text primary key,
  permissions jsonb not null default '{
    "view": true,
    "create": false,
    "edit": false,
    "delete": false,
    "publish": false,
    "manageUsers": false,
    "manageSettings": false
  }'::jsonb,
  created_at timestamptz not null default now()
);

-- 2. Admin Users (linked to Supabase auth.users)
create table if not exists admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  role_name text not null references roles(name) default 'Viewer',
  status text not null default 'Active' check (status in ('Active', 'Inactive')),
  last_active timestamptz default now(),
  created_at timestamptz not null default now()
);

-- 3. Platform Settings
create table if not exists platform_settings (
  id text primary key default 'default',
  general jsonb not null default '{}'::jsonb,
  appearance jsonb not null default '{}'::jsonb,
  advanced jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 4. Categories
create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('ecosystem', 'component')),
  name text not null,
  slug text not null,
  description text default '',
  icon text default 'layers',
  display_order int not null default 1,
  status text not null default 'Active' check (status in ('Active', 'Inactive')),
  created_at timestamptz not null default now(),
  unique (type, slug)
);

-- 5. Tags
create table if not exists tags (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text default '',
  color text not null default '#2563eb',
  created_at timestamptz not null default now()
);

-- 6. Ecosystems
create table if not exists ecosystems (
  id text primary key,
  name text not null,
  short_description text default '',
  description text default '',
  image_url text not null default '',
  thumbnail_url text default '',
  image_width int not null default 1672,
  image_height int not null default 941,
  status text not null default 'draft' check (status in ('draft', 'published')),
  category_id uuid references categories(id) on delete set null,
  seo_title text default '',
  seo_description text default '',
  created_by uuid references admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. Components
create table if not exists components (
  id text primary key,
  title text not null,
  category text default 'General',
  category_id uuid references categories(id) on delete set null,
  short_description text default '',
  detailed_description text default '',
  image_url text default '',
  gallery jsonb not null default '[]'::jsonb,
  icon text default '',
  status text not null default 'published' check (status in ('draft', 'published')),
  applications jsonb not null default '[]'::jsonb,
  connected_systems jsonb not null default '[]'::jsonb,
  external_links jsonb not null default '[]'::jsonb,
  seo_title text default '',
  seo_description text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. Hotspots (Ecosystem <-> Component mapping + normalized 0-100 coordinates)
create table if not exists hotspots (
  id text primary key,
  ecosystem_id text not null references ecosystems(id) on delete cascade,
  component_id text not null references components(id) on delete cascade,
  x numeric(6,2) check (x is null or (x >= 0 and x <= 100)),
  y numeric(6,2) check (y is null or (y >= 0 and y <= 100)),
  mapped boolean not null default false,
  hotspot_type text not null default 'point' check (hotspot_type in ('point', 'route')),
  label text default '',
  description text default '',
  visible boolean not null default true,
  display_order int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (ecosystem_id, component_id)
);

-- 9. Component Features
create table if not exists component_features (
  id uuid primary key default gen_random_uuid(),
  component_id text not null references components(id) on delete cascade,
  title text not null,
  description text default '',
  display_order int not null default 1
);

-- 10. Component Technical Specifications
create table if not exists component_specifications (
  id uuid primary key default gen_random_uuid(),
  component_id text not null references components(id) on delete cascade,
  spec_key text not null,
  spec_value text not null default '',
  display_order int not null default 1
);

-- 11. Tag Join Tables
create table if not exists ecosystem_tags (
  ecosystem_id text not null references ecosystems(id) on delete cascade,
  tag_id uuid not null references tags(id) on delete cascade,
  primary key (ecosystem_id, tag_id)
);

create table if not exists component_tags (
  component_id text not null references components(id) on delete cascade,
  tag_id uuid not null references tags(id) on delete cascade,
  primary key (component_id, tag_id)
);

-- 12. Media Library Assets
create table if not exists media_assets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  storage_path text not null default '',
  url text not null,
  media_type text not null default 'image' check (media_type in ('image', 'video', 'document')),
  format text not null default 'JPG',
  size_bytes bigint not null default 0,
  ecosystem_id text references ecosystems(id) on delete set null,
  component_id text references components(id) on delete set null,
  uploaded_by uuid references admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 13. CSV Import History
create table if not exists csv_import_history (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  import_type text not null default 'Bulk CSV',
  total_records int not null default 0,
  success_count int not null default 0,
  failed_count int not null default 0,
  skipped_count int not null default 0,
  status text not null default 'Completed',
  error_report jsonb not null default '[]'::jsonb,
  imported_by text not null default 'Administrator',
  imported_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_hotspots_ecosystem on hotspots(ecosystem_id);
create index if not exists idx_hotspots_component on hotspots(component_id);
create index if not exists idx_features_component on component_features(component_id);
create index if not exists idx_specs_component on component_specifications(component_id);
create index if not exists idx_media_ecosystem on media_assets(ecosystem_id);

-- Public Read-Only RLS Policies (Draft ecosystems are never publicly readable)
alter table ecosystems enable row level security;
alter table hotspots enable row level security;
alter table components enable row level security;

create policy "Public can read published ecosystems"
  on ecosystems for select
  using (status = 'published');

create policy "Public can read visible hotspots of published ecosystems"
  on hotspots for select
  using (
    visible = true and mapped = true and exists (
      select 1 from ecosystems e where e.id = hotspots.ecosystem_id and e.status = 'published'
    )
  );

create policy "Public can read published components"
  on components for select
  using (status = 'published');

-- Supabase Storage Bucket for Ecosystem Media
insert into storage.buckets (id, name, public)
values ('ecosystem-media', 'ecosystem-media', true)
on conflict (id) do nothing;
