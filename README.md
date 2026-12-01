# FULUS Storefront & Commerce Admin

Premium FULUS retail storefront and matching commerce dashboard. The original approved HTML design is preserved at `docs/design-reference/fulus-original-storefront.html` and is the visual source of truth for the live Next.js storefront.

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
The additive FULUS commerce schema starts at `supabase/migrations/0001_fulus_commerce.sql`. Apply every migration not yet recorded in Supabase, in numeric order. Apply `0006_fulus_order_lifecycle_and_roles.sql` before enabling customer order submission and `0007_fulus_public_rate_limits.sql` before exposing public checkout or order tracking. Do not assume a GitHub migration file has been applied to the live database.

To provision the first administrator:
1. Create or invite the administrator through Supabase Authentication.
2. Insert the matching profile using that authenticated user's UUID:
   `insert into public.fulus_admin_profiles(id,full_name,role) values ('AUTH_USER_UUID','FULUS Owner','owner');`
3. Sign in at `/admin/login`.

The migrations create isolated `fulus_*` commerce tables and a `fulus-product-images` bucket. Existing FULUS POS tables and customer business data are left untouched. This keeps the storefront's online catalogue and orders separate until a deliberate POS/inventory sync contract is designed.

## Current commerce scope
- Public FULUS storefront catalogue reads active products from `fulus_products`.
- Admin overview, product creation/editing, inventory and image upload.
- Customer order requests, atomic stock reservation, order tracking and owner/admin order/payment status updates.
- Cancelling an order releases its reserved stock once; cancelled orders cannot be reopened.
- Public checkout is limited to 8 order requests per client IP per hour; order tracking is limited to 20 attempts per client IP per 15 minutes. The limits are enforced in Postgres RPCs so direct anonymous RPC calls use the same limits.
- Product image uploads validate both declared MIME type and file signature.
- The public catalogue requests only columns explicitly granted to anonymous users.
- Storefront and admin share the FULUS dark/electric-blue identity.

FULUS is retail-only; wholesale enquiry and trade-partner features are intentionally excluded. Preserve the original storefront's dark/electric-blue visual language, orbital product hero, category/catalogue composition, quality section and oversized footer. Do not redesign without approval. The cart submits an order request and reserves stock atomically. It does not collect payment or confirm delivery. Payment-provider and delivery integrations must be configured separately before paid online checkout can be enabled.
