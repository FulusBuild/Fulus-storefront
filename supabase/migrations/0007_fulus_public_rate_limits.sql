-- Add database-enforced abuse limits to public checkout and order tracking.
-- Limits are keyed by the client IP supplied by the Supabase/PostgREST gateway.
-- Because enforcement lives inside the RPCs, direct anon RPC calls cannot bypass it.

create table if not exists public.fulus_public_rate_limits (
  key text primary key,
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0)
);

create index if not exists fulus_public_rate_limits_window_idx
  on public.fulus_public_rate_limits(window_started_at);

alter table public.fulus_public_rate_limits enable row level security;
revoke all on table public.fulus_public_rate_limits from public, anon, authenticated;

create or replace function public.fulus_consume_rate_limit(
  p_scope text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_headers jsonb := '{}'::jsonb;
  v_client_ip text;
  v_key text;
  v_now timestamptz := now();
  v_count integer;
begin
  if p_scope not in ('checkout', 'track-order')
     or p_limit < 1
     or p_window_seconds < 1 then
    return false;
  end if;

  begin
    v_headers := coalesce(
      nullif(current_setting('request.headers', true), '')::jsonb,
      '{}'::jsonb
    );
  exception when others then
    v_headers := '{}'::jsonb;
  end;

  -- Supabase's API gateway supplies the forwarded client address. Use a
  -- fail-closed shared bucket if the request context has no address.
  v_client_ip := nullif(
    btrim(split_part(coalesce(
      v_headers ->> 'cf-connecting-ip',
      v_headers ->> 'x-real-ip',
      v_headers ->> 'x-forwarded-for',
      'unknown'
    ), ',', 1)),
    ''
  );

  -- Keep the limiter table bounded as new client addresses appear over time.
  delete from public.fulus_public_rate_limits
    where window_started_at < v_now - interval '48 hours';

  v_key := md5(p_scope || ':' || coalesce(v_client_ip, 'unknown'));

  insert into public.fulus_public_rate_limits(key, window_started_at, request_count)
  values (v_key, v_now, 1)
  on conflict (key) do update
    set window_started_at = case
          when public.fulus_public_rate_limits.window_started_at
               <= v_now - make_interval(secs => p_window_seconds)
            then v_now
          else public.fulus_public_rate_limits.window_started_at
        end,
        request_count = case
          when public.fulus_public_rate_limits.window_started_at
               <= v_now - make_interval(secs => p_window_seconds)
            then 1
          else public.fulus_public_rate_limits.request_count + 1
        end
  returning request_count into v_count;

  return v_count <= p_limit;
end;
$$;

revoke all on function public.fulus_consume_rate_limit(text, integer, integer) from public, anon, authenticated;

create or replace function public.fulus_place_order(
  p_customer_name text,
  p_phone text,
  p_email text,
  p_items jsonb
)
returns table(order_id uuid, order_number text, total_amount numeric)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_order_number text;
  v_total numeric(12,2) := 0;
  v_line record;
  v_product public.fulus_products%rowtype;
  v_count integer;
begin
  if length(trim(coalesce(p_customer_name, ''))) < 2
     or length(trim(p_customer_name)) > 120 then
    raise exception 'Enter a valid customer name.';
  end if;

  if length(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g')) not between 7 and 16 then
    raise exception 'Enter a valid phone number.';
  end if;

  if p_email is not null and (
    length(p_email) > 254
    or p_email !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  ) then
    raise exception 'Enter a valid email address.';
  end if;

  if coalesce(jsonb_typeof(p_items), '') <> 'array' then
    raise exception 'Your bag contains invalid items.';
  end if;

  select jsonb_array_length(p_items) into v_count;
  if v_count < 1 or v_count > 30 then
    raise exception 'Your bag contains an invalid number of items.';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer)
    where item.product_id is null
       or item.quantity is null
       or item.quantity < 1
       or item.quantity > 20
  ) or exists (
    select 1
    from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer)
    group by item.product_id
    having sum(item.quantity) > 20
  ) then
    raise exception 'Your bag contains invalid quantities.';
  end if;

  if not public.fulus_consume_rate_limit('checkout', 8, 3600) then
    raise exception 'FULUS_RATE_LIMIT: Too many order requests. Please wait before trying again.';
  end if;

  insert into public.fulus_orders(customer_name, phone, email)
  values (trim(p_customer_name), trim(p_phone), nullif(trim(coalesce(p_email, '')), ''))
  returning id, fulus_orders.order_number
  into v_order_id, v_order_number;

  -- Stable ordering avoids deadlocks when two carts contain overlapping products.
  for v_line in
    select item.product_id, sum(item.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer)
    group by item.product_id
    order by item.product_id
  loop
    select *
      into v_product
      from public.fulus_products
      where id = v_line.product_id
        and status = 'active'
      for update;

    if not found or v_product.stock_quantity < v_line.quantity then
      raise exception 'A product in your bag is no longer available or has insufficient stock.';
    end if;

    update public.fulus_products
      set stock_quantity = stock_quantity - v_line.quantity,
          updated_at = now()
      where id = v_product.id;

    insert into public.fulus_order_items(
      order_id, product_id, product_name, quantity, unit_price
    ) values (
      v_order_id, v_product.id, v_product.name, v_line.quantity, v_product.price
    );

    v_total := v_total + (v_product.price * v_line.quantity);
  end loop;

  update public.fulus_orders
    set total_amount = v_total,
        inventory_adjusted = true,
        updated_at = now()
    where id = v_order_id;

  return query select v_order_id, v_order_number, v_total;
end;
$$;

create or replace function public.fulus_track_order(
  p_order_number text,
  p_phone text
)
returns setof jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_phone_digits text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
begin
  if p_order_number !~ '^FUL-[A-F0-9]{10}$'
     or length(v_phone_digits) not between 7 and 16 then
    return;
  end if;

  if not public.fulus_consume_rate_limit('track-order', 20, 900) then
    raise exception 'FULUS_RATE_LIMIT: Too many tracking attempts. Please wait before trying again.';
  end if;

  return query
  select jsonb_build_object(
    'order_number', o.order_number,
    'status', o.status,
    'payment_status', o.payment_status,
    'total_amount', o.total_amount,
    'created_at', o.created_at,
    'updated_at', o.updated_at,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'product_name', oi.product_name,
        'quantity', oi.quantity,
        'unit_price', oi.unit_price
      ) order by oi.created_at)
      from public.fulus_order_items oi
      where oi.order_id = o.id
    ), '[]'::jsonb)
  )
  from public.fulus_orders o
  where o.order_number = upper(p_order_number)
    and regexp_replace(o.phone, '[^0-9]', '', 'g') = v_phone_digits;
end;
$$;

revoke all on function public.fulus_place_order(text, text, text, jsonb) from public;
revoke all on function public.fulus_track_order(text, text) from public;
grant execute on function public.fulus_place_order(text, text, text, jsonb) to anon, authenticated;
grant execute on function public.fulus_track_order(text, text) to anon, authenticated;
