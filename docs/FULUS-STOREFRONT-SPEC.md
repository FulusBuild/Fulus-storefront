# FULUS Storefront Specification

**Product:** FULUS retail storefront  
**Repository:** `FulusBuild/Fulus-storefront`  
**Visual source of truth:** `docs/design-reference/fulus-original-storefront.html`  
**Origin:** Saki, Oyo State, Nigeria  
**Ambition:** Nigeria, Togo and wider West Africa

## 1. Non-negotiable design direction

The original single-file FULUS HTML storefront is the approved visual reference. It was recovered from PR #1 commit `4ebb4dacfd86f6d8314e90750bb757aa576dd7ce` and preserved in this repository. The live Next.js storefront must retain its visual identity and page composition. Do not substitute a new art direction or redesign it without the user's approval.

The reference's visual language:
- Near-black background `#0b0c0e`, electric blue `#3d7bff`, light text `#eef0f3`, muted grey and thin translucent borders.
- Barlow Condensed display typography, Barlow Semi Condensed labels and Inter body text.
- Fixed geometric FULUS header, oversized “POWER YOUR EVERYDAY.” hero, circular orbital product showcase, scrolling brand marquee.
- “TESTED. VERIFIED. READY.” quality section with animated segmented power ring.
- Image-led category cards, dark product cards, filters, search and sort.
- Right-side product detail drawer, shopping-bag drawer, restrained camera-flash/toast interactions.
- Visit FULUS contact/location section and oversized typographic footer.
- Responsive desktop/mobile layouts and reduced-motion support.

Do not replace the approved layout with the later “STAY IN YOUR ELEMENT” design. The recovered HTML is retained as a design reference; the production route is implemented in React/Next.js and uses live catalogue data.

The prototype contained sample products, sample prices, illustrative imagery and a wholesale section. Those are not production truth:
- Never copy prototype sample product data or prices into the live catalogue.
- Use real products, prices and images managed through the FULUS admin.
- Wholesale, reseller, trade-partner and wholesale enquiry features are explicitly out of scope. Keep the storefront retail-only.

## 2. Header and navigation

Fixed header with geometric FULUS mark, wordmark, HOME / SHOP / CATEGORIES / ABOUT / CONTACT navigation, search, cart count and SHOP NOW action. Compact and add a translucent dark surface on scroll. Mobile navigation must be keyboard/touch accessible.

## 3. Hero and product showcase

Preserve the original hero composition:
- Eyebrow: “FULUS · TECHNOLOGY & ACCESSORIES”.
- Heading: “POWER YOUR EVERYDAY.”
- Supporting copy about dependable everyday phone accessories.
- “EXPLORE THE STORE” and “OUR STANDARD” actions.
- Circular orbital showcase with up to six real featured products.
- Active product category, name, description and live price.
- Dots, mouse-wheel/touch navigation and click-to-open product details.
- When the catalogue is empty, show a deliberate FULUS-branded empty state rather than invented products.

## 4. Quality section

Preserve “THE FULUS STANDARD” / “TESTED. VERIFIED. READY.” with the segmented electric-blue power ring and three principles: Choose well, Check quality, Stay powered. Do not invent inspection counts, customer ratings or certification claims.

## 5. Categories

Show image-led cards based on actual categories represented in the catalogue. Each card displays a real product count and filters the catalogue when selected. Never display illustrative or fabricated category counts. If there are no products, show a useful empty state.

## 6. Catalogue

Retain the original catalogue composition and interactions:
- Responsive three-column desktop grid and two-column mobile grid.
- Product image, category, product name, live price, featured marker when configured.
- Search, category filters and price/name sorting.
- Product details action and add-to-bag action.
- Empty search/category state.
- Product details and pricing must come from Supabase. No sample ratings, fabricated availability or sample price labels.

## 7. Product details

Clicking a product opens the original right-side drawer, full-width on small screens. Show its image, name, category, description, live price, quantity selector and add-to-bag action. Only show technical specifications, warranty, variants and delivery promises when actual product data exists. Do not invent missing specifications.

## 8. Cart and order requests

The cart shows product thumbnails, names, unit prices, quantities, line totals and estimated total. It supports quantity changes, removal, continue shopping and checkout.

Checkout collects customer name and phone, with optional email. The server recalculates prices from current active products, checks inventory, reserves stock atomically and records order-item snapshots. Customers can track an order using its reference and checkout phone number. Owners/admins can update order and payment status. Cancelling releases reserved stock exactly once.

This is an order request, not online payment collection. Do not display a successful payment state unless a real payment provider confirms it. Delivery and payment arrangements remain manual until explicitly integrated.

## 9. Visit and support

Preserve the original “COME IN. STAY CONNECTED.” contact section. Identify Saki, Oyo State, Nigeria as FULUS's origin and Nigeria · Togo · West Africa as the expansion ambition. Store addresses, opening hours and map pins must not be invented. Use configured WhatsApp/support email where available. Keep order tracking accessible.

## 10. Footer

Preserve the oversized FULUS wordmark, brand sign-off, navigation and legal/support link areas. Use configured support contacts only. No wholesale or reseller links.

## 11. Mobile, accessibility and performance

- No horizontal overflow; touch-friendly controls and drawers.
- Semantic HTML, keyboard access, clear focus indicators and accessible labels.
- Respect `prefers-reduced-motion`.
- Lazy-load product imagery and avoid layout shifts.
- Avoid invented content where live data is unavailable.
- Every visible control must work or be clearly identified as unavailable.

## 12. Admin and commerce architecture

The existing admin workspace remains part of this project:
- Product creation/editing and secure image uploads.
- Inventory management.
- Order review, order lifecycle and payment-status recording.
- Store contact/settings management.
- Owner/admin authorization and isolated `fulus_*` commerce schema.

Keep public storefront data separate from private/admin-only columns. Keep prices, stock checks and order lifecycle authority server-side. Do not modify FULUS-mobile production tables or data as part of this storefront work.

## 13. Completion criteria

- The live Next.js homepage visually follows the recovered original HTML reference.
- Catalogue, categories, search, sort, product drawer, cart, checkout request and order tracking work with live data.
- Retail-only scope is respected.
- Admin product, inventory and order workflows are tested.
- Mobile and desktop layouts are inspected.
- Staging database lifecycle tests pass before enabling production checkout.
- Production migrations/data changes require explicit approval.
- The Vercel build and preview are green, and the rendered preview is visually inspected before production release.
