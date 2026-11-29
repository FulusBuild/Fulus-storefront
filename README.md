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
1. Open the Supabase SQL editor for the FULUS commerce project.
2. Run `supabase/migrations/0001_fulus_commerce.sql`.
3. Create the first admin user through Supabase Authentication (invite or create user).
4. Insert the matching profile using the authenticated user's UUID:
   `insert into public.fulus_admin_profiles(id,full_name,role) values ('AUTH_USER_UUID','FULUS Owner','owner');`
5. Configure the two public environment variables in the Vercel project and redeploy.

The migration creates isolated `fulus_*` commerce tables and a `fulus-product-images` bucket. It does not copy the unrelated legacy business schema or its content.

## Current commerce scope
- Public FULUS storefront catalogue reads active products from `fulus_products`.
- Admin overview, product creation/editing, inventory and image upload.
- Order list and order/payment status updates.
- Storefront and admin share the FULUS dark/electric-blue identity.

Payment processing, delivery integrations, checkout and automated inventory reservation are intentionally not represented as active until their providers and business rules are configured.
