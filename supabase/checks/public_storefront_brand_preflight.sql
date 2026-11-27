-- Read-only metadata and row-existence checks for the production rollout.
with required_columns(name, category) as (
  values ('id', 'N'), ('brand_name', 'S'), ('hero_eyebrow', 'S'),
    ('hero_headline_prefix', 'S'), ('hero_subtitle', 'S'), ('hero_background_image', 'S'),
    ('hero_background_webp', 'S'), ('whatsapp_number', 'S'), ('storefront', 'J')
), protected_tables(name) as (
  values ('brand_settings'), ('orders'), ('admin_credentials'), ('products'), ('delivery_quotes')
), public_roles(name) as (
  values ('anon'), ('authenticated')
)
select
  current_setting('server_version') as postgres_version,
  current_setting('server_version_num')::integer >= 150000 as version_compatible,
  to_regclass('public.omans_public_storefront_brand') is null as view_name_available,
  not exists (
    select from required_columns required
    left join pg_attribute column_info on column_info.attrelid = 'public.brand_settings'::regclass
      and column_info.attname = required.name and column_info.attnum > 0 and not column_info.attisdropped
    left join pg_type column_type on column_type.oid = column_info.atttypid
    where not coalesce(case when required.category = 'J' then column_type.oid = 'jsonb'::regtype
                            else column_type.typcategory::text = required.category end, false)
  ) as required_columns_compatible,
  exists (select from public.brand_settings where id = 1) as saved_brand_row_exists,
  not exists (
    select from protected_tables tables
    left join pg_class relation on relation.oid = to_regclass('public.' || tables.name)
    where not coalesce(relation.relrowsecurity, false)
  ) as protected_tables_have_rls,
  not exists (
    select from protected_tables tables cross join public_roles roles
    where has_table_privilege(roles.name, 'public.' || tables.name, 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')
       or has_any_column_privilege(roles.name, 'public.' || tables.name, 'SELECT, INSERT, UPDATE, REFERENCES')
  ) as public_roles_lack_direct_access,
  has_schema_privilege('anon', 'public', 'USAGE') as anonymous_can_resolve_view,
  has_table_privilege('service_role', 'public.brand_settings', 'SELECT')
    and has_table_privilege('service_role', 'public.brand_settings', 'UPDATE')
    and (select rolbypassrls from pg_roles where rolname = 'service_role') as backend_can_manage_brand;
