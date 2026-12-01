-- Remove broad default column grants from anon before granting the public catalogue projection.
revoke all privileges on table public.fulus_products from anon;
revoke all privileges (id,name,slug,description,category,sku,price,compare_at_price,stock_quantity,image_url,status,featured,created_at,updated_at) on table public.fulus_products from anon;
grant select(id,name,slug,description,category,price,compare_at_price,image_url,featured,status,created_at)
on table public.fulus_products to anon;