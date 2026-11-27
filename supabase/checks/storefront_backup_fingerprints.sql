-- Compare a production read-only result to the isolated restore in UTC.
-- The output contains aggregate counts and fingerprints, never customer rows.
with snapshots as (
  select 'products' as table_name, count(*) as row_count,
    string_agg(to_jsonb(p)::text, E'\n' order by p.id) as contents from public.products p
  union all
  select 'orders', count(*), string_agg(to_jsonb(o)::text, E'\n' order by o.id) from public.orders o
  union all
  select 'brand_settings', count(*), string_agg(to_jsonb(b)::text, E'\n' order by b.id) from public.brand_settings b
  union all
  select 'delivery_quotes', count(*), string_agg(to_jsonb(d)::text, E'\n' order by d.id) from public.delivery_quotes d
  union all
  select 'admin_credentials', count(*), string_agg(to_jsonb(a)::text, E'\n' order by a.username collate "C")
  from public.admin_credentials a
)
select table_name, row_count, current_setting('TimeZone') as session_time_zone,
  encode(sha256(convert_to(coalesce(contents, ''), 'UTF8')), 'hex') as fingerprint
from snapshots order by table_name collate "C";
