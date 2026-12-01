-- Restrict anonymous reads to storefront-safe product columns.
revoke select on table public.fulus_products from anon;
grant select(id,name,slug,description,category,price,compare_at_price,image_url,featured,status,created_at)
on table public.fulus_products to anon;