\set ON_ERROR_STOP on
-- Load only a disposable fixture database.
\ir merchant_catalogue.sql
\ir ../migrations/202611190002_momo_payment_instructions.sql

create temp table prior_products as select to_jsonb(p) as row from public.products p;
create temp table prior_orders as select to_jsonb(o) as row from public.orders o;
create temp table prior_brand as select to_jsonb(b) as row from public.brand_settings b;
\ir ../migrations/202611260001_public_storefront_brand.sql
\ir ../migrations/202611260001_public_storefront_brand.sql

do $$
begin
  if (select array_agg(row order by row) from prior_products) is distinct from
     (select array_agg(to_jsonb(p) order by to_jsonb(p)) from public.products p)
  or (select array_agg(row order by row) from prior_orders) is distinct from
     (select array_agg(to_jsonb(o) order by to_jsonb(o)) from public.orders o)
  or (select array_agg(row order by row) from prior_brand) is distinct from
     (select array_agg(to_jsonb(b) order by to_jsonb(b)) from public.brand_settings b)
  then raise exception 'Read-only projection changed existing rows'; end if;

  if has_table_privilege('anon', 'public.brand_settings', 'SELECT')
  or has_table_privilege('anon', 'public.orders', 'SELECT')
  or has_table_privilege('anon', 'public.admin_credentials', 'SELECT')
  or has_table_privilege('authenticated', 'public.omans_public_storefront_brand', 'SELECT')
  or has_table_privilege('anon', 'public.omans_public_storefront_brand', 'UPDATE')
  or has_table_privilege('anon', 'public.omans_public_storefront_brand', 'INSERT')
  or has_table_privilege('anon', 'public.omans_public_storefront_brand', 'DELETE')
  or not has_table_privilege('anon', 'public.omans_public_storefront_brand', 'SELECT')
  then raise exception 'Public projection privileges are incorrect'; end if;
end
$$;

set role service_role;
update public.brand_settings set
  brand_name = 'Updated Fixture Atelier',
  hero_background_image = 'https://res.cloudinary.com/fixture/image/upload/v2/flower.webp',
  momo_payment_instructions = 'Private fixture note',
  storefront = '{
    "contact":{"instagram":"fixture","email":{"privateNote":"not public"},"privateNote":"not public"},
    "sections":{"featured":{"title":"Featured fragrances","privateNote":"not public"},"privateNote":{"title":"not public"}},
    "collectionVisibility":{"women":true,"gift-sets":{"privateNote":"not public"},"privateNote":false},
    "collectionDefinitions":[{"id":"women","name":"Fragrances","visible":false,"privateNote":"not public"}],
    "priceRules":"not public","affordableThreshold":100
  }'
where id = 1;
reset role;

set role anon;
do $$
declare
  saved jsonb;
begin
  select to_jsonb(brand) into strict saved from public.omans_public_storefront_brand brand;
  if saved->>'brandName' is distinct from 'Updated Fixture Atelier'
  or saved->>'heroBackgroundImage' is distinct from 'https://res.cloudinary.com/fixture/image/upload/v2/flower.webp'
  or saved#>>'{storefront,contact,instagram}' is distinct from 'fixture'
  or saved#>>'{storefront,sections,featured,title}' is distinct from 'Featured fragrances'
  or saved#>>'{storefront,collectionVisibility,women}' is distinct from 'true'
  or saved#>>'{storefront,collectionDefinitions,0,visible}' is distinct from 'false'
  or saved#>>'{storefront,affordableThreshold}' is distinct from '100'
  or saved::text ~ 'momo|settingsRevision|privateNote|priceRules'
  then raise exception 'Public projection did not reflect the saved edit or exposed private fields'; end if;
end
$$;
reset role;

select 'Public Brand Settings projection fixture passed' as result;
