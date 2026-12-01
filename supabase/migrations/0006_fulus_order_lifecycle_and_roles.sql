-- Complete FULUS retail order lifecycle and tighten administrator permissions.
-- Apply this migration to the FULUS Supabase project before enabling customer orders.

alter table public.fulus_orders
  add column if not exists inventory_adjusted boolean not null default false;

create or replace function public.is_fulus_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.fulus_admin_profiles
    where id = auth.uid()
      and role in ('owner', 'admin')
  );
$$;

create or replace function public.is_fulus_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.fulus_admin_profiles
    where id = auth.uid()
      and role in ('owner', 'admin', 'staff')
  );
$$;

revoke all on function public.is_fulus_admin() from public;
revoke all on function public.is_fulus_staff() from public;
grant execute on function public.is_fulus_admin() to authenticated;
grant execute on function public.is_fulus_staff() to authenticated;

-- Staff can read orders, but only owners/admins can change them.
drop policy if exists "FULUS admins manage orders" on public.fulus_orders;
drop policy if exists "FULUS staff read orders" on public.fulus_orders;
create policy "FULUS staff read orders"
  on public.fulus_orders for select to authenticated
  using (public.is_fulus_staff());
create policy "FULUS admins manage orders"
  on public.fulus_orders for all to authenticated
  using (public.is_fulus_admin())
  with check (public.is_fulus_admin());

drop policy if exists "FULUS admins manage order items" on public.fulus_order_items;
drop policy if exists "FULUS staff read order items" on public.fulus_order_items;
create policy "FULUS staff read order items"
  on public.fulus_order_items for select to authenticated
  using (public.is_fulus_staff());
create policy "FULUS admins manage order items"
  on public.fulus_order_items for all to authenticated
  using (public.is_fulus_admin())
  with check (public.is_fulus_admin());

-- Checkout is a single transaction: validate live prices and stock, reserve stock,
-- and persist immutable order-item price/name snapshots.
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
  ) then
    raise exception 'Your bag contains invalid quantities.';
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

-- Order lookup returns only the fields needed by the customer tracking page.
-- Both the order reference and phone number must match.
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

-- Only owners/admins can change order/payment state. Cancelling restores reserved
-- inventory exactly once; cancelled orders cannot be reopened.
create or replace function public.fulus_update_order(
  p_order_id uuid,
  p_status text,
  p_payment_status text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.fulus_orders%rowtype;
  v_item record;
begin
  if not public.is_fulus_admin() then
    raise exception 'You are not authorised to update FULUS orders.';
  end if;

  if coalesce(p_status, '') not in ('new', 'processing', 'ready', 'shipped', 'completed', 'cancelled')
     or coalesce(p_payment_status, '') not in ('pending', 'paid', 'failed', 'refunded') then
    raise exception 'Invalid order or payment status.';
  end if;

  select *
    into v_order
    from public.fulus_orders
    where id = p_order_id
    for update;

  if not found then
    raise exception 'Order not found.';
  end if;

  if v_order.status = 'cancelled' and p_status <> 'cancelled' then
    raise exception 'Cancelled orders cannot be reopened.';
  end if;

  if p_status = 'cancelled' and v_order.status <> 'cancelled' then
    if v_order.inventory_adjusted then
      for v_item in
        select product_id, quantity
        from public.fulus_order_items
        where order_id = v_order.id
          and product_id is not null
        order by product_id
      loop
        update public.fulus_products
          set stock_quantity = stock_quantity + v_item.quantity,
              updated_at = now()
          where id = v_item.product_id;
      end loop;
    end if;

    update public.fulus_orders
      set inventory_adjusted = false
      where id = v_order.id;
  end if;

  update public.fulus_orders
    set status = p_status,
        payment_status = p_payment_status,
        updated_at = now()
    where id = v_order.id;
end;
$$;

revoke all on function public.fulus_place_order(text, text, text, jsonb) from public;
revoke all on function public.fulus_track_order(text, text) from public;
revoke all on function public.fulus_update_order(uuid, text, text) from public;
grant execute on function public.fulus_place_order(text, text, text, jsonb) to anon, authenticated;
grant execute on function public.fulus_track_order(text, text) to anon, authenticated;
grant execute on function public.fulus_update_order(uuid, text, text) to authenticated;
