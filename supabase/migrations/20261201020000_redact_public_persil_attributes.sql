update public.spatial_layers as layer
set geojson = jsonb_set(
  layer.geojson,
  '{features}',
  coalesce(
    (
      select jsonb_agg(
        case
          when jsonb_typeof(item.feature -> 'properties') = 'object' then
            jsonb_set(
              item.feature,
              '{properties}',
              coalesce(
                (
                  select jsonb_object_agg(property.key, property.value)
                  from jsonb_each(item.feature -> 'properties') as property(key, value)
                  where lower(property.key) not in ('nop', 'name')
                ),
                '{}'::jsonb
              )
            )
          else item.feature
        end
        order by item.ordinality
      )
      from jsonb_array_elements(layer.geojson -> 'features')
        with ordinality as item(feature, ordinality)
    ),
    '[]'::jsonb
  )
),
updated_at = now()
where layer.layer_key = 'persil'
  and exists (
    select 1
    from jsonb_array_elements(layer.geojson -> 'features') as item(feature)
    cross join lateral jsonb_each(
      case
        when jsonb_typeof(item.feature -> 'properties') = 'object'
          then item.feature -> 'properties'
        else '{}'::jsonb
      end
    ) as property(key, value)
    where lower(property.key) in ('nop', 'name')
  );
