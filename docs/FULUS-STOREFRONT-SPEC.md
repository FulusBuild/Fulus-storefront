# FULUS Storefront — Product & Experience Specification

**Status:** Product brief / implementation target  
**Repository:** `FulusBuild/Fulus-storefront`  
**Brand:** FULUS  
**Market:** Originating in Saki, Nigeria; planned expansion to Lomé, Togo, and wider West Africa.

This document records the requested scope and acceptance criteria for the FULUS premium phone-accessories storefront. It is a product specification, not a claim that every integration below is already implemented or configured.

## 1. Brand and visual identity

Position FULUS as premium but accessible, modern, technology-driven, trustworthy and international, with room for retail and wholesale expansion. Avoid the visual language of an ordinary neighbourhood accessories shop.

- Dark premium aesthetic with electric-blue accents.
- Background `#0b0c0e`; primary text `#eef0f3`; muted text `#8d929b`.
- Borders `rgba(255,255,255,.1)`; primary blue `#3d7bff`; secondary blue `#7aa4ff`; cards `#121317`.
- Display: Barlow Condensed 500/600/700. Uppercase labels: Barlow Semi Condensed 500/600. Body: Inter 400/500/600.
- Subtle static grain, refined shadows, premium spacing and smooth transitions.

Core message: **QUALITY. TRUST. TECHNOLOGY. COMMERCE.**  
Footer sign-off: **FULUS — TECHNOLOGY FOR EVERYDAY LIFE.**

## 2. Header and navigation

Create a fixed header with a distinctive geometric blue FULUS symbol, wordmark, HOME / SHOP / CATEGORIES / ABOUT / CONTACT navigation, cart with animated count, search and account icons, and a blue SHOP NOW action. On scroll, compact the header, add a translucent dark surface with backdrop blur and a subtle bottom border. On mobile, use a compact menu.

## 3. Hero — rotating product showcase

Build a visually striking top-down showcase around a gigantic circular charging-cable-inspired ring. Its centre sits below the viewport so only the upper arc is visible. Arrange six individual product visuals along the arc:

1. Premium fast-charging adapter.
2. Braided Type-C charging cable.
3. Wireless Bluetooth earbuds.
4. High-capacity power bank.
5. Premium smartphone protective case.
6. Wireless charging accessory.

Each product has its own image, scale, name, short description, price, maximum opacity and visibility range, and clickable detail interaction. Add scattered supporting accessories and packaging around each product.

The ring rotates with scroll: the next product enters from the right and the previous leaves on the left. Use requestAnimationFrame for animation and avoid unnecessary redraws. Active-product changes should slide the previous title upward, fade/blur supporting details, raise the next title into place, and animate accessories into position with spring-like motion.

Interactions:
- Mouse-wheel navigation, touch dragging, arrow keys, clickable pagination dots, smooth snapping.
- Enter opens the active product.
- On active-product hover, show four blue viewfinder corner brackets, a central focus indicator and a floating blue “● VIEW PRODUCT” pill that follows the cursor; slightly enlarge the product.
- Show “SCROLL OR DRAG TO EXPLORE”.

Hero copy:
- Eyebrow: “FULUS · TECHNOLOGY & ACCESSORIES”
- Heading: “POWER YOUR / EVERYDAY.”
- Description: “Discover carefully selected phone accessories designed to keep you connected, productive and powered throughout your day.”
- Display active product category, name, description, price, rating and VIEW PRODUCT action.

## 4. Product detail drawer

Clicking a product opens a right-side drawer (full-width on mobile) containing image, name, price, rating, description, availability, relevant specifications, variant/colour selectors, quantity, warranty and delivery information.

Specification fields depend on category. Examples:
- **Charging adapter:** output power, charging protocol, USB ports, compatibility, input voltage, warranty.
- **Cable:** connector type, length, maximum charging power, data-transfer support, material, compatibility.
- **Power bank:** capacity, output power, charging ports, input ports, charging technology, weight.
- **Earphones:** Bluetooth version, battery life, charging time, noise cancellation, water resistance, compatibility.

Add-to-cart sequence:
1. Brief camera-flash-inspired effect.
2. Animate product image toward cart icon.
3. Update cart quantity and animate badge.
4. Change button to “ADDED TO CART ✓”.
5. Show confirmation toast.
6. Close drawer after successful addition.

## 5. The Power Bench — quality assurance

Heading: **“TESTED. / VERIFIED. / READY.”**

Description: “At Fulus, we believe that the right accessory should do more than look good. It should perform reliably, charge safely and stand up to everyday use.”

Include animated statistics for products inspected, quality checks performed and customer satisfaction. Make a large nine-segment power indicator the central visual: nine rotating segments, electric-blue illuminated centre, scroll response, hover expansion and dynamic power readout. Use smooth SVG animation without rebuilding the SVG every frame.

## 6. Product categories

Heading: **“EVERYTHING / YOU NEED.”**

Show premium image-led cards for:
1. Charging cables.
2. Charging adapters.
3. Power banks.
4. Earphones and headphones.
5. Phone cases.
6. Screen protectors.
7. Bluetooth accessories.
8. Wireless charging.
9. Memory cards and storage.
10. Other mobile accessories.

Each card includes category image, name, short description, product count and Explore category action. Hover: subtle image scale, blue illumination and smooth transitions.

## 7. Product catalogue

Heading: **“BUILT FOR / EVERY CONNECTION.”**

Responsive three-column catalogue. Each card includes image, product name, category, price, rating, stock status and add-to-cart action. Include category filters, price sorting, search, availability filtering and pagination or Load More. Product imagery should lazy-load and cards should have premium hover animations.

Initial illustrative products and prices (editable data, not values to scatter through UI code):

| Product | Category | Example price |
|---|---|---:|
| Volt 33W | Fast charging adapter | ₦12,500 |
| Flex Type-C | Braided Type-C cable | ₦4,500 |
| AirBeat Pro | Wireless earbuds | ₦18,000 |
| PowerCore 20K | Power bank | ₦35,000 |
| Shield Glass | Tempered glass | ₦3,000 |
| FlexCase | Protective phone case | ₦6,500 |
| Volt 65W | High-power adapter | ₦22,000 |
| AirBeat Lite | Bluetooth earbuds | ₦11,000 |
| PowerCore 10K | Compact power bank | ₦21,000 |

Product names, prices, images, variants and inventory must be editable through a future product-management system and sourced from a data-driven catalogue.

## 8. Cart and checkout

Implement an interactive cart dropdown/drawer showing thumbnail, product name, selected variant, quantity, unit price, remove control, subtotal and total. Support quantity increase/decrease, removal, continue shopping and proceed to checkout. Keep the cart dynamic and mobile-friendly.

Checkout must be designed for configurable payment-provider integration. Do not simulate successful real payments. Until a provider is configured, clearly label payment and checkout as placeholders and do not claim an order is paid.

## 9. Visit FULUS — physical stores

Heading: **“COME IN. / FIND YOUR NEXT ESSENTIAL.”**

Show configurable store location(s), opening hours, contact information, a Google Maps integration placeholder and WhatsApp contact action. Include a store enquiry form with name, phone number, product of interest and message; show a polished confirmation state on submission. Store details must support multiple locations and remain configurable.

## 10. Wholesale and partnerships

Heading: **“BUY MORE. / GROW WITH FULUS.”**

Description: “Looking to stock your shop or grow your retail business? Fulus is building a reliable supply network for phone accessories and mobile technology products.”

Communicate competitive wholesale pricing, product sourcing and supply, and long-term business partnerships. “BECOME A RESELLER” opens a wholesale enquiry form with business name, contact person, phone, email, country, city, estimated monthly purchasing volume and product categories of interest.

## 11. Footer

Use a giant FULUS wordmark in Barlow Condensed 700 with a white-to-grey text gradient. Include links for Shop, Categories, Wholesale, About Fulus, Contact, Privacy Policy and Terms and Conditions, plus social links and the brand sign-off above.

## 12. Mobile, accessibility and performance

- Fully responsive; no horizontal overflow.
- Touch-friendly showcase, readable product cards, full-width product drawer, mobile cart and accessible checkout.
- Respect `prefers-reduced-motion`.
- Semantic HTML, keyboard navigation and accessible contrast.
- Efficient animations; requestAnimationFrame only where needed.
- Lazy-load and optimise product images; avoid layout shifts and excessive blur filters.
- Use IntersectionObserver for section reveals.
- Keep mobile performance excellent and avoid unnecessary DOM updates.

## 13. Commerce architecture and future FULUS integration

Build a clear, extensible architecture for:
- Product management, categories, variants, pricing and inventory.
- Shopping cart, orders, customer information, checkout and payment integration.
- Delivery options and wholesale enquiries.

Keep product data separate from presentation. Prepare integration boundaries for future FULUS business-management software:
- Shared product catalogue and real-time inventory.
- Multiple physical locations and branch-specific stock.
- Sales synchronisation, customer records and order management.
- Wholesale pricing and financial reporting.
- Online purchases should eventually create orders in FULUS management software.
- Inventory should update when an order is confirmed, according to configured payment/order rules.

## 14. Configuration and security

Provide production-minded environment-variable placeholders and integration seams for payment, maps, WhatsApp, analytics, inventory and business-management integrations. Never expose secret keys in client-side code. Keep payment, inventory and order authority server-side when those integrations are implemented. Clearly distinguish configured integrations from placeholders.

## 15. Delivery and acceptance criteria

- The GitHub repository is the source of truth.
- Deploy the finished storefront to the connected Vercel project.
- Verify production build and deployment before calling the work complete.
- All visible controls should work or be clearly marked as future/configuration placeholders.
- The final experience should feel deliberate, polished and premium—not like a static landing-page mockup.

**Design direction:** a premium digital storefront for an ambitious technology-commerce company serving Nigeria and the wider West African market.
