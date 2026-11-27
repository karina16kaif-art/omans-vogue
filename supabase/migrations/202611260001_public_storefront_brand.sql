begin;

-- Public read model of the merchant's single settings row. The view owner
-- reads the base table. The anonymous API role can read only this projection.
create or replace view public.omans_public_storefront_brand
with (security_barrier = true, security_invoker = false) as
select
  nullif(coalesce(settings.brand_name, to_jsonb(settings)->>'hero_title'), '') as "brandName",
  nullif(settings.hero_eyebrow, '') as "heroEyebrow",
  nullif(coalesce(settings.hero_headline_prefix, to_jsonb(settings)->>'hero_prefix'), '') as "heroHeadlinePrefix",
  nullif(settings.hero_subtitle, '') as "heroSubtitle",
  nullif(coalesce(settings.hero_background_image, to_jsonb(settings)->>'hero_background_url'), '') as "heroBackgroundImage",
  nullif(settings.hero_background_webp, '') as "heroBackgroundWebp",
  nullif(settings.whatsapp_number, '') as "whatsappNumber",
  case when jsonb_typeof(settings.storefront) = 'object' then jsonb_strip_nulls(jsonb_build_object(
    'sections', (
      select jsonb_object_agg(section.key, jsonb_strip_nulls(jsonb_build_object(
        'visible', case when jsonb_typeof(section.value->'visible') = 'boolean' then section.value->'visible' end,
        'title', case when jsonb_typeof(section.value->'title') = 'string' then section.value->'title' end,
        'description', case when jsonb_typeof(section.value->'description') = 'string' then section.value->'description' end
      )))
      from jsonb_each(case when jsonb_typeof(settings.storefront->'sections') = 'object'
                          then settings.storefront->'sections' else '{}'::jsonb end) as section
      where section.key in ('collections', 'newArrivals', 'bestSellers', 'featured', 'gifts', 'fulfilment')
        and jsonb_typeof(section.value) = 'object'
    ),
    'collectionVisibility', (
      select jsonb_object_agg(collection.key, collection.value)
      from jsonb_each(case when jsonb_typeof(settings.storefront->'collectionVisibility') = 'object'
                          then settings.storefront->'collectionVisibility' else '{}'::jsonb end) as collection
      where collection.key in ('women', 'men', 'unisex', 'bath-body-works', 'gift-sets', 'affordable', '100ml')
        and jsonb_typeof(collection.value) = 'boolean'
    ),
    'collectionDefinitions', case when jsonb_typeof(settings.storefront->'collectionDefinitions') = 'array' then (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', collection.value->'id',
        'name', collection.value->'name',
        'visible', collection.value->'visible' is distinct from 'false'::jsonb
      ) order by collection.position), '[]'::jsonb)
      from jsonb_array_elements(settings.storefront->'collectionDefinitions') with ordinality as collection(value, position)
      where jsonb_typeof(collection.value->'id') = 'string'
        and jsonb_typeof(collection.value->'name') = 'string'
    ) end,
    'affordableThreshold', case when jsonb_typeof(settings.storefront->'affordableThreshold') = 'number'
      then settings.storefront->'affordableThreshold' end,
    'contact', case when jsonb_typeof(settings.storefront->'contact') = 'object' then jsonb_build_object(
      'whatsapp', case when jsonb_typeof(settings.storefront#>'{contact,whatsapp}') = 'string' then settings.storefront#>'{contact,whatsapp}' end,
      'email', case when jsonb_typeof(settings.storefront#>'{contact,email}') = 'string' then settings.storefront#>'{contact,email}' end,
      'instagram', case when jsonb_typeof(settings.storefront#>'{contact,instagram}') = 'string' then settings.storefront#>'{contact,instagram}' end
    ) end
  )) end as storefront
from public.brand_settings as settings
where settings.id = 1;

revoke all on public.omans_public_storefront_brand from public, anon, authenticated, service_role;
grant select on public.omans_public_storefront_brand to anon;

commit;
