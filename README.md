# FULUS Storefront & Commerce Admin

Premium FULUS customer storefront and matching commerce dashboard.

## Stack
- Next.js App Router, React, TypeScript, Tailwind CSS
- Supabase Auth, Postgres, Row Level Security and Storage
- Shared FULUS brand system across storefront and admin

## Environment
Set these in Vercel and local development:
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY

Never expose a Supabase service-role key in browser code.

## Supabase setup
The additive FULUS storefront commerce migration is recorded at `supabase/migrations/0001_fulus_commerce.sql` and has been applied to the existing FULUS backend project.

To provision the first administrator:
1. Create or invite the administrator through Supabase Authentication.
2. Insert the matching profile using that authenticated user's UUID:
   `insert into public.fulus_admin_profiles(id,full_name,role) values ('AUTH_USER_UUID','FULUS Owner','owner');`
3. Sign in at `/admin/login`.

The migration creates isolated `fulus_*` commerce tables and a `fulus-product-images` bucket. Existing FULUS POS tables and customer business data are left untouched. This keeps the storefront's online catalogue and orders separate until a deliberate POS/inventory sync contract is designed.

## Current commerce scope
- Public FULUS storefront catalogue reads active products from `fulus_products`.
- Admin overview, product creation/editing, inventory and image upload.
- Order list and order/payment status updates.
- Storefront and admin share the FULUS dark/electric-blue identity.

Payment processing, delivery integrations, checkout and automated inventory reservation are intentionally not represented as active until their providers and business rules are configured.
