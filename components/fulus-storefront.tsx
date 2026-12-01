"use client";

import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, BatteryCharging, Check, Headphones, Minus, Plus, Search, ShieldCheck, ShoppingBag, X, Zap } from "lucide-react";

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  category: string | null;
  price: number;
  compare_at_price: number | null;
  image_url: string | null;
  featured: boolean;
};
type CartLine = { product: Product; quantity: number };
type StoreSettings = {
  store_name: string;
  support_email: string | null;
  whatsapp_number: string | null;
  currency: string;
};

const formatMoney = (value: number, currency: string) => {
  try {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency: currency || "NGN", maximumFractionDigits: 0 }).format(value);
  } catch {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(value);
  }
};

export default function FulusStorefront({ products, settings }: { products: Product[]; settings: StoreSettings }) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("featured");
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [detailQuantity, setDetailQuantity] = useState(1);
  const [heroIndex, setHeroIndex] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [orderConfirmation, setOrderConfirmation] = useState<{ order_number: string; total_amount: number } | null>(null);
  const heroLock = useRef(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("fulus-cart");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setCart(parsed.filter((line) => line?.product?.id && Number.isInteger(line.quantity) && line.quantity > 0 && line.quantity <= 20));
      }
    } catch {}
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    try { localStorage.setItem("fulus-cart", JSON.stringify(cart)); } catch {}
  }, [cart]);

  const categoryNames = useMemo(
    () => Array.from(new Set(products.map((product) => product.category?.trim()).filter((value): value is string => Boolean(value)))).slice(0, 10),
    [products],
  );
  const heroProducts = useMemo(() => {
    const featured = products.filter((product) => product.featured);
    return (featured.length >= 3 ? featured : products).slice(0, 6);
  }, [products]);
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    const list = products.filter((product) => {
      const matchesQuery = !term || (product.name + " " + (product.category ?? "") + " " + (product.description ?? "")).toLowerCase().includes(term);
      const matchesCategory = category === "All" || (product.category ?? "").toLowerCase() === category.toLowerCase();
      return matchesQuery && matchesCategory;
    });
    return [...list].sort((a, b) => {
      if (sort === "low") return a.price - b.price;
      if (sort === "high") return b.price - a.price;
      if (sort === "name") return a.name.localeCompare(b.name);
      return Number(b.featured) - Number(a.featured);
    });
  }, [products, query, category, sort]);

  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  const total = cart.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
  const currency = settings.currency || "NGN";
  const money = (value: number) => formatMoney(value, currency);
  const whatsapp = settings.whatsapp_number?.replace(/\\D/g, "");

  function add(product: Product, quantity = 1) {
    setCart((old) => old.some((line) => line.product.id === product.id)
      ? old.map((line) => line.product.id === product.id ? { ...line, product, quantity: Math.min(20, line.quantity + quantity) } : line)
      : [...old, { product, quantity: Math.min(20, quantity) }]);
    setActiveProduct(null);
    setCartOpen(true);
    setOrderConfirmation(null);
    setCheckoutError("");
  }

  function change(id: string, delta: number) {
    setCart((old) => old.map((line) => line.product.id === id
      ? { ...line, quantity: Math.min(20, line.quantity + delta) }
      : line).filter((line) => line.quantity > 0));
  }

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCheckoutBusy(true);
    setCheckoutError("");
    try {
      const response = await fetch("/api/store/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customerName,
          phone: customerPhone,
          email: customerEmail,
          items: cart.map((line) => ({ product_id: line.product.id, quantity: line.quantity })),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "We couldn't place your order. Please try again.");
      setOrderConfirmation(result.order);
      setCart([]);
      setCustomerName("");
      setCustomerPhone("");
      setCustomerEmail("");
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : "We couldn't place your order. Please try again.");
    } finally {
      setCheckoutBusy(false);
    }
  }

  function chooseCategory(value: string) {
    setCategory(value);
    document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
  }

  function moveHero(direction: number) {
    setHeroIndex((current) => (current + direction + heroProducts.length) % Math.max(heroProducts.length, 1));
  }

  return <div className="fulus-original-store">
    <header id="header" className={scrolled ? "scrolled" : ""}>
      <div className="wrap nav">
        <a className="brand" href="#home" aria-label="FULUS home"><i className="mark" />FULUS</a>
        <nav className={mobileOpen ? "navlinks open" : "navlinks"} id="navlinks">
          <a onClick={() => setMobileOpen(false)} href="#home">HOME</a>
          <a onClick={() => setMobileOpen(false)} href="#shop">SHOP</a>
          <a onClick={() => setMobileOpen(false)} href="#categories">CATEGORIES</a>
          <a onClick={() => setMobileOpen(false)} href="#about">ABOUT</a>
          <a onClick={() => setMobileOpen(false)} href="#visit">CONTACT</a>
        </nav>
        <div className="actions">
          <button className="icon search-btn" onClick={() => { document.getElementById("catalogSearch")?.focus(); document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" }); }} aria-label="Search products"><Search size={18}/></button>
          <button className="icon" onClick={() => setCartOpen(true)} aria-label="Open shopping bag"><ShoppingBag size={19}/><span className="count">{count}</span></button>
          <button className="icon menu" onClick={() => setMobileOpen((value) => !value)} aria-label="Toggle navigation">{mobileOpen ? <X size={19}/> : <span>☰</span>}</button>
          <a className="btn small" href="#shop">SHOP NOW ↗</a>
        </div>
      </div>
    </header>

    <main>
      <section className="hero" id="home">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <div className="eyebrow">FULUS · TECHNOLOGY & ACCESSORIES</div>
            <h1>POWER<br/><span>YOUR</span><br/>EVERYDAY.</h1>
            <p>Carefully selected phone accessories designed to keep you connected, productive and powered throughout your day.</p>
            <div className="hero-cta"><a className="btn" href="#shop">EXPLORE THE STORE ↗</a><a className="btn ghost" href="#about">OUR STANDARD</a></div>
            <div className="hero-stats"><div><strong>{products.length.toString().padStart(2, "0")}</strong><small>Available essentials</small></div><div><strong>24/7</strong><small>Stay connected</small></div></div>
          </div>
          <div className="showcase" id="showcase" onWheel={(event) => { if (Math.abs(event.deltaY) > 18 && !heroLock.current) { moveHero(event.deltaY > 0 ? 1 : -1); heroLock.current = true; window.setTimeout(() => { heroLock.current = false; }, 550); } }} onTouchStart={(event) => { touchStartX.current = event.touches[0]?.clientX ?? null; }} onTouchEnd={(event) => { if (touchStartX.current !== null) { const distance = event.changedTouches[0].clientX - touchStartX.current; if (Math.abs(distance) > 35) moveHero(distance < 0 ? 1 : -1); touchStartX.current = null; } }}>
            <div className="orbit"/>
            <div className="orbit-center"><div><b>F.</b>POWER<br/>YOUR DAY</div></div>
            {heroProducts.map((product, index) => {
              const offset = (index - heroIndex + heroProducts.length) % heroProducts.length;
              const angle = offset * (Math.PI * 2 / Math.max(heroProducts.length, 1)) - Math.PI / 2;
              const radius = 260;
              const x = Math.cos(angle) * radius;
              const y = Math.sin(angle) * radius * .78;
              return <button key={product.id} type="button" className={index === heroIndex ? "hero-product active" : "hero-product"} style={{ left: `calc(52% + ${x}px - 115px)`, top: `calc(52% + ${y}px - 125px)`, transform: `scale(${index === heroIndex ? 1.12 : .78})` }} onClick={() => { setActiveProduct(product); setDetailQuantity(1); }} aria-label={"View " + product.name}>
                {product.image_url ? <img src={product.image_url} alt={product.name}/> : <span className="hero-placeholder"><Zap size={42}/></span>}
                <span className="focus"><i/><b/><em/></span>
              </button>;
            })}
            {heroProducts.length === 0 && <div className="hero-empty"><b>F.</b><span>FULUS / EVERYDAY ESSENTIALS</span></div>}
            <div className="hint">SCROLL OR DRAG TO EXPLORE</div>
            {heroProducts[heroIndex] && <div className="show-label"><small>{String(heroIndex + 1).padStart(2, "0")} / {(heroProducts[heroIndex].category || "ESSENTIAL").toUpperCase()}</small><h3>{heroProducts[heroIndex].name}</h3><p>{heroProducts[heroIndex].description || "A FULUS everyday essential."}</p><strong>{money(heroProducts[heroIndex].price)}</strong></div>}
            <div className="dots">{heroProducts.map((product, index) => <button key={product.id} className={index === heroIndex ? "dot active" : "dot"} onClick={() => setHeroIndex(index)} aria-label={"Show " + product.name}/>)}</div>
          </div>
        </div>
      </section>

      <div className="marquee"><div className="marquee-track">{Array.from({ length: 2 }).flatMap((_, repeat) => ["POWER YOUR EVERYDAY", "BUILT FOR EVERY CONNECTION", "TECHNOLOGY THAT MOVES WITH YOU", "QUALITY YOU CAN FEEL"].map((item, index) => <span key={repeat + "-" + index}>{item} <b>✳</b></span>))}</div></div>

      <section className="section bench" id="about">
        <div className="wrap bench-grid">
          <div className="bench-copy reveal"><div className="eyebrow">THE FULUS STANDARD</div><h2>TESTED.<br/><span>VERIFIED.</span><br/>READY.</h2><p>The right accessory should do more than look good. It should perform reliably, charge safely and stand up to everyday use. We are building FULUS around thoughtful product selection, clear information and a better buying experience.</p><div className="checks"><div><strong>01</strong><small>Choose well</small></div><div><strong>02</strong><small>Check quality</small></div><div><strong>03</strong><small>Stay powered</small></div></div></div>
          <div className="power-visual reveal"><div className="power-ring"><div className="segments"/><div className="power-core"><div><strong>FULUS</strong><small>POWER YOUR DAY</small></div></div></div></div>
        </div>
      </section>

      <section className="section" id="categories">
        <div className="wrap">
          <div className="section-head reveal"><div><div className="eyebrow">FIND YOUR ESSENTIAL</div><h2>EVERYTHING<br/><span>YOU NEED.</span></h2></div><p>From the cable in your bag to the power bank that saves your day. Explore essentials that keep your devices ready.</p></div>
          <div className="category-grid">
            {categoryNames.map((name) => {
              const matches = products.filter((product) => (product.category || "").toLowerCase() === name.toLowerCase());
              const image = matches.find((product) => product.image_url)?.image_url;
              return <button key={name} type="button" className="category-card" onClick={() => chooseCategory(name)}>
                {image && <img loading="lazy" src={image} alt=""/>}
                <small>FULUS COLLECTION</small><h3>{name}</h3><span>{matches.length} {matches.length === 1 ? "product" : "products"}</span>
              </button>;
            })}
            {categoryNames.length === 0 && <div className="empty">Our collections are being prepared. New products will appear here soon.</div>}
          </div>
        </div>
      </section>

      <section className="section catalog" id="shop">
        <div className="wrap">
          <div className="section-head reveal"><div><div className="eyebrow">THE FULUS CATALOGUE</div><h2>BUILT FOR<br/><span>EVERY CONNECTION.</span></h2></div><p>Everyday accessories selected for useful features, dependable performance and considered design.</p></div>
          <div className="toolbar"><div className="filters"><button className={category === "All" ? "filter active" : "filter"} onClick={() => setCategory("All")}>ALL</button>{categoryNames.map((name) => <button key={name} className={category === name ? "filter active" : "filter"} onClick={() => setCategory(name)}>{name}</button>)}</div>
            <div className="catalog-controls"><label className="catalog-search-wrap"><Search size={14}/><input className="catalog-search" id="catalogSearch" type="search" placeholder="Search products" aria-label="Search products" value={query} onChange={(event) => setQuery(event.target.value)}/></label><select className="sort" value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort products"><option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="name">Name: A to Z</option></select></div>
          </div>
          <div className="product-grid">
            {filtered.map((product, index) => <article key={product.id} className="product-card">
              <button type="button" className="product-image" onClick={() => { setActiveProduct(product); setDetailQuantity(1); }} aria-label={"View details for " + product.name}>
                {product.featured && <span className="badge">FEATURED</span>}
                {product.image_url ? <img loading="lazy" src={product.image_url} alt={product.name}/> : <span className="product-placeholder"><Zap size={42}/><small>FULUS / {String(index + 1).padStart(2, "0")}</small></span>}
              </button>
              <div className="product-info"><div className="product-top"><div><small>{product.category || "FULUS ESSENTIAL"}</small><h3>{product.name}</h3></div></div><p>{product.description || "A carefully selected everyday essential from FULUS."}</p><div className="product-bottom"><div className="price">{money(product.price)}{product.compare_at_price && product.compare_at_price > product.price && <small><del>{money(product.compare_at_price)}</del></small>}</div><div className="product-actions"><button className="details" onClick={() => { setActiveProduct(product); setDetailQuantity(1); }}>DETAILS</button><button className="add" onClick={() => add(product)} aria-label={"Add " + product.name + " to bag"}><Plus size={18}/></button></div></div></div>
            </article>)}
            {filtered.length === 0 && <div className="empty">{products.length === 0 ? "The FULUS catalogue is being prepared. Check back soon." : "No products match your search or this category. Try another filter."}</div>}
          </div>
          <p className="catalog-note">Product details and prices are provided by FULUS. Availability is confirmed during order processing.</p>
        </div>
      </section>

      <section className="section" id="visit">
        <div className="wrap">
          <div className="section-head reveal"><div><div className="eyebrow">WE WOULD LOVE TO HEAR FROM YOU</div><h2>COME IN.<br/><span>STAY CONNECTED.</span></h2></div><p>Questions about a product or an order? Get in touch with the FULUS team.</p></div>
          <div className="visit-grid">
            <div className="visit-card reveal"><div className="eyebrow">VISIT FULUS</div><h3>YOUR NEXT ESSENTIAL IS CLOSER THAN YOU THINK.</h3><p>FULUS is growing from Saki, Nigeria. Store details and opening hours will be published here as locations are confirmed.</p><div className="store-lines"><div><b>Location</b><span>Saki, Oyo State, Nigeria</span></div><div><b>Expansion</b><span>Nigeria · Togo · West Africa</span></div><div><b>Hours</b><span>To be confirmed</span></div><div><b>Contact</b><span>{settings.support_email || (whatsapp ? "WhatsApp support" : "Contact details coming soon")}</span></div></div><a href="#shop" className="btn ghost">EXPLORE PRODUCTS ↗</a><div className="store-actions">{whatsapp && <a className="btn small ghost" href={"https://wa.me/" + whatsapp} target="_blank" rel="noreferrer">WHATSAPP ↗</a>}{settings.support_email && <a className="btn small ghost" href={"mailto:" + settings.support_email}>EMAIL FULUS ↗</a>}</div></div>
            <div className="visit-card reveal"><div className="eyebrow">ORDER SUPPORT</div><h3>LET'S TALK.</h3><p>Need help with an order? Have your order reference ready so the team can assist you.</p><div className="store-lines"><div><b>Orders</b><span>Track an existing order</span></div><div><b>Products</b><span>Ask about product details</span></div><div><b>Support</b><span>Contact FULUS directly</span></div></div><div className="store-actions"><a className="btn" href="/track-order">TRACK AN ORDER ↗</a>{whatsapp && <a className="btn ghost" href={"https://wa.me/" + whatsapp} target="_blank" rel="noreferrer">CONTACT SUPPORT ↗</a>}</div></div>
          </div>
        </div>
      </section>
    </main>

    <footer><div className="wrap"><div className="footer-top"><div><div className="footer-brand">FULUS</div><div className="eyebrow" style={{ marginTop: 25 }}>TECHNOLOGY FOR EVERYDAY LIFE.</div></div><div className="footer-links"><div><strong>EXPLORE</strong><a href="#shop">Shop</a><a href="#categories">Categories</a><a href="#about">Our standard</a></div><div><strong>SUPPORT</strong><a href="/track-order">Track an order</a>{whatsapp && <a href={"https://wa.me/" + whatsapp} target="_blank" rel="noreferrer">WhatsApp</a>}{settings.support_email && <a href={"mailto:" + settings.support_email}>Email FULUS</a>}</div><div><strong>ACCOUNT</strong><a href="/admin/login">Admin access</a></div></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} FULUS. ALL RIGHTS RESERVED.</span><span>QUALITY · TRUST · TECHNOLOGY · COMMERCE</span></div></div></footer>

    {(cartOpen || activeProduct) && <div className="overlay open" onClick={() => { setCartOpen(false); setActiveProduct(null); }} aria-hidden="true"/>}
    {activeProduct && <aside className="drawer open" role="dialog" aria-modal="true" aria-labelledby="productTitle"><div className="drawer-head"><small>PRODUCT DETAILS</small><button className="icon close" onClick={() => setActiveProduct(null)} aria-label="Close product details"><X/></button></div><div className="drawer-content"><div className="drawer-image">{activeProduct.image_url ? <img src={activeProduct.image_url} alt={activeProduct.name}/> : <Zap size={52}/>}</div><div className="eyebrow">{activeProduct.category || "FULUS ESSENTIAL"}</div><h2 id="productTitle">{activeProduct.name}</h2><p className="desc">{activeProduct.description || "A carefully selected everyday essential from FULUS."}</p><div className="specs"><div><small>Price</small><strong>{money(activeProduct.price)}</strong></div><div><small>Availability</small><strong>Confirmed with your order</strong></div></div></div><div className="drawer-foot"><div className="price">{money(activeProduct.price * detailQuantity)}</div><div className="qty"><button onClick={() => setDetailQuantity((value) => Math.max(1, value - 1))} aria-label="Decrease quantity">−</button><span>{detailQuantity}</span><button onClick={() => setDetailQuantity((value) => Math.min(20, value + 1))} aria-label="Increase quantity">+</button></div><button className="btn" onClick={() => add(activeProduct, detailQuantity)}>ADD TO BAG</button></div></aside>}

    {cartOpen && <aside className="cart-drawer open" role="dialog" aria-modal="true" aria-labelledby="cartTitle"><div className="drawer-head"><small id="cartTitle">YOUR SHOPPING BAG <span>({count})</span></small><button className="icon close" onClick={() => setCartOpen(false)} aria-label="Close shopping bag"><X/></button></div>
      {orderConfirmation ? <div className="cart-confirmation"><div className="eyebrow">ORDER RECEIVED</div><h2>THANK YOU.</h2><p>Your order request has been recorded. Our team will confirm delivery and payment arrangements with you.</p><strong>{orderConfirmation.order_number}</strong><div className="price">{money(Number(orderConfirmation.total_amount))}</div><a className="btn" href="/track-order">TRACK YOUR ORDER ↗</a></div>
      : cart.length ? <><div className="cart-items">{cart.map((line) => <div className="cart-item" key={line.product.id}><div className="cart-thumb">{line.product.image_url ? <img src={line.product.image_url} alt=""/> : <Zap/>}</div><div><h4>{line.product.name}</h4><small>{money(line.product.price)} each</small><div className="qty"><button onClick={() => change(line.product.id, -1)} aria-label="Decrease quantity">−</button><span>{line.quantity}</span><button onClick={() => change(line.product.id, 1)} aria-label="Increase quantity">+</button></div></div><strong>{money(line.product.price * line.quantity)}</strong></div>)}</div><div className="cart-summary"><div className="summary-row total"><span>ESTIMATED TOTAL</span><strong>{money(total)}</strong></div><p>Submit your order request. FULUS will confirm availability, delivery and payment arrangements before fulfilment.</p><form className="form" onSubmit={placeOrder}><label className="field-label">FULL NAME<input name="customer_name" value={customerName} onChange={(event) => setCustomerName(event.target.value)} minLength={2} maxLength={120} autoComplete="name" required/></label><label className="field-label">PHONE NUMBER<input name="phone" type="tel" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} maxLength={24} autoComplete="tel" required/></label><label className="field-label">EMAIL (OPTIONAL)<input name="email" type="email" value={customerEmail} onChange={(event) => setCustomerEmail(event.target.value)} maxLength={254} autoComplete="email"/></label>{checkoutError && <p role="alert" className="checkout-error">{checkoutError}</p>}<button className="btn full-width" type="submit" disabled={checkoutBusy}>{checkoutBusy ? "SUBMITTING…" : "PLACE ORDER REQUEST ↗"}</button></form></div></>
      : <div className="cart-empty"><ShoppingBag size={34}/><p>Your shopping bag is empty.</p><button className="btn" onClick={() => { setCartOpen(false); document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" }); }}>EXPLORE THE STORE ↗</button></div>}
    </aside>}
    <div className="flash" aria-hidden="true"/>
  </div>;
}
