"use client";

import { type FormEvent, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, BatteryCharging, Check, ChevronDown, Headphones, Menu, Minus, Plus, Search, ShieldCheck, ShoppingBag, X, Zap } from "lucide-react";

type Product = {
  id: string; name: string; slug: string; description: string | null; category: string | null;
  price: number; compare_at_price: number | null; image_url: string | null; featured: boolean;
};
type CartLine = { product: Product; quantity: number };
type StoreSettings = {
  store_name: string;
  support_email: string | null;
  whatsapp_number: string | null;
  currency: string;
};

const money = (value: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(value);
const categories = ["ALL", "CHARGING", "AUDIO", "PROTECTION", "ACCESSORIES"];
const categoryTerms: Record<string, string[]> = {
  CHARGING: ["charg", "power", "adapter", "cable"],
  AUDIO: ["audio", "earbud", "headphone", "speaker", "sound"],
  PROTECTION: ["case", "protect", "screen", "glass", "cover"],
};
const knownCategoryTerms = Object.values(categoryTerms).flat();

export default function FulusStorefront({ products, settings }: { products: Product[]; settings: StoreSettings }) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("ALL");
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [orderConfirmation, setOrderConfirmation] = useState<{ order_number: string; total_amount: number } | null>(null);

  useEffect(() => {
    try { const saved = localStorage.getItem("fulus-cart"); if (saved) setCart(JSON.parse(saved)); } catch {}
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => { try { localStorage.setItem("fulus-cart", JSON.stringify(cart)); } catch {} }, [cart]);

  const filtered = useMemo(() => products.filter((p) => {
    const matchesQuery = (p.name + " " + (p.category ?? "") + " " + (p.description ?? "")).toLowerCase().includes(query.toLowerCase());
    const c = (p.category ?? "").toLowerCase();
    const matchesCategory = category === "ALL" ||
      (category === "ACCESSORIES"
        ? !knownCategoryTerms.some((term) => c.includes(term))
        : (categoryTerms[category] ?? []).some((term) => c.includes(term)));
    return matchesQuery && matchesCategory;
  }), [products, query, category]);
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  const total = cart.reduce((sum, line) => sum + line.product.price * line.quantity, 0);

  function add(product: Product) {
    setCart((old) => old.some((line) => line.product.id === product.id)
      ? old.map((line) => line.product.id === product.id ? { ...line, quantity: Math.min(20, line.quantity + 1) } : line)
      : [...old, { product, quantity: 1 }]);
    setCartOpen(true);
    setOrderConfirmation(null);
    setCheckoutError("");
    setActiveProduct(null);
  }
  function change(id: string, delta: number) {
    setCart((old) => old.map((line) => line.product.id === id ? { ...line, quantity: Math.min(20, line.quantity + delta) } : line).filter((line) => line.quantity > 0));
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


  return <main className="fulus-store">
    <div className="topline"><span>FULUS / TECHNOLOGY FOR EVERYDAY LIFE</span><span className="topline-right"><i /> CURATED FOR YOUR EVERYDAY <span className="topline-index">NG · WEST AFRICA</span></span></div>
    <header className={scrolled ? "store-header is-scrolled" : "store-header"}>
      <a className="wordmark" href="#top" aria-label="Fulus home"><span className="wordmark-symbol">F</span><span>FULUS<small>POWER YOUR EVERYDAY</small></span></a>
      <nav className="desktop-nav"><a href="#collection">COLLECTION</a><a href="#bench">THE POWER BENCH</a><a href="#story">OUR STANDARD</a></nav>
      <div className="header-actions"><button className="icon-button search-trigger" onClick={() => document.getElementById("catalogue-search")?.focus()} aria-label="Search products"><Search size={18}/></button><button className="bag-button" onClick={() => setCartOpen(true)}><ShoppingBag size={17}/><span>BAG</span><b>{count.toString().padStart(2, "0")}</b></button><button className="mobile-menu" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu">{mobileOpen ? <X/> : <Menu/>}</button></div>
      {mobileOpen && <div className="mobile-nav"><a onClick={() => setMobileOpen(false)} href="#collection">COLLECTION</a><a onClick={() => setMobileOpen(false)} href="#bench">THE POWER BENCH</a><a onClick={() => setMobileOpen(false)} href="#story">OUR STANDARD</a></div>}
    </header>

    <section id="top" className="lens-hero">
      <div className="hero-noise"/>
      <div className="hero-meta"><span>01 — THE FULUS EDIT</span><span>POWER / PROTECTION / SOUND</span></div>
      <div className="hero-copy"><p className="kicker"><span className="blue-dot"/> ACCESSORIES, CONSIDERED.</p><h1>STAY<br/><em>IN</em> <span>YOUR</span><br/>ELEMENT<span className="period">.</span></h1><p className="hero-description">Everyday technology, chosen with intention. Discover dependable essentials that keep you connected, protected and ready for what’s next.</p><div className="hero-buttons"><a className="button-blue" href="#collection">EXPLORE THE COLLECTION <ArrowUpRight size={15}/></a><a className="text-link" href="#story">THE FULUS STANDARD <ArrowDown size={14}/></a></div></div>
      <div className="lens-stage" aria-hidden="true"><div className="lens-orbit orbit-one"/><div className="lens-orbit orbit-two"/><div className="lens-orbit orbit-three"/><div className="lens-core"><div className="lens-glass"/><div className="lens-mark">F<span> / 01</span></div></div><div className="orbit-label label-top">ENGINEERED FOR EVERYDAY</div><div className="orbit-label label-bottom">FULUS · EST. FOR WHAT'S NEXT</div><div className="orbit-cross cross-a"/><div className="orbit-cross cross-b"/></div>
      <div className="hero-foot"><span>SCROLL TO DISCOVER</span><span className="scroll-line"/><span>01 / 04</span></div>
      <div className="hero-side-note">QUALITY IS NOT AN EXTRA. IT IS THE STARTING POINT.</div>
    </section>

    <section className="manifesto-strip"><span>GOOD TECH SHOULD JUST WORK.</span><span className="strip-star">✳</span><span>BUILT AROUND YOUR DAY.</span><span className="strip-star">✳</span><span>POWER WITHOUT COMPROMISE.</span></section>

    <section id="collection" className="collection-section">
      <div className="section-heading"><div><p className="kicker"><span className="blue-dot"/> THE FULUS COLLECTION / 001</p><h2>THE EVERYDAY<br/><span>ESSENTIALS.</span></h2></div><p className="section-intro">A considered selection of the things you reach for every day. Useful by design. Selected for dependable performance.</p></div>
      <div className="catalogue-toolbar"><div className="category-tabs">{categories.map((item) => <button key={item} onClick={() => setCategory(item)} className={category === item ? "category-tab active" : "category-tab"}>{item}</button>)}</div><label className="search-box"><Search size={15}/><input id="catalogue-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="SEARCH THE COLLECTION"/></label></div>
      {filtered.length ? <div className="product-grid">{filtered.map((p, i) => <article key={p.id} className="product-card" style={{ animationDelay: (i * 70) + "ms" }}><button className="product-visual" onClick={() => setActiveProduct(p)} aria-label={"View " + p.name}>{p.image_url ? <img src={p.image_url} alt={p.name}/> : <div className="product-placeholder"><div className="placeholder-orbit"/><Zap size={42}/><span>FULUS / OBJECT {String(i + 1).padStart(2, "0")}</span></div>}<span className="product-index">F / {String(i + 1).padStart(2, "0")}</span><span className="quick-view">QUICK VIEW <ArrowUpRight size={13}/></span></button><div className="product-info"><div><p className="product-category">{p.category || "FULUS ESSENTIAL"}</p><h3>{p.name}</h3></div><button className="add-small" onClick={() => add(p)} aria-label={"Add " + p.name + " to bag"}><Plus size={17}/></button></div><div className="product-price"><strong>{money(p.price)}</strong>{p.compare_at_price && p.compare_at_price > p.price && <del>{money(p.compare_at_price)}</del>}</div></article>)}</div> : <div className="empty-catalogue"><div className="empty-icon"><ShoppingBag size={25}/></div><p className="kicker">THE SHELF IS BEING PREPARED</p><h3>Good things<br/>are on the way.</h3><p>Our current collection will appear here as products are added to the FULUS store.</p></div>}
      <div className="collection-bottom"><span>SHOWING {filtered.length.toString().padStart(2, "0")} / {products.length.toString().padStart(2, "0")} OBJECTS</span><span>SELECTED WITH INTENTION <span className="blue-dot"/></span></div>
    </section>

    <section id="bench" className="bench-section"><div className="bench-visual"><div className="bench-iris"><div className="iris-ring ring-a"/><div className="iris-ring ring-b"/><div className="iris-ring ring-c"/><div className="iris-center"><ShieldCheck size={34}/><span>THE FULUS<br/>STANDARD</span></div></div><span className="bench-coordinate">QUALITY CONTROL / F-001</span><span className="bench-caption">A CLOSER LOOK AT WHAT MATTERS.</span></div><div className="bench-copy"><p className="kicker"><span className="blue-dot"/> THE POWER BENCH</p><h2>TESTED<br/>BY <em>INTENT.</em><br/>CHOSEN<br/>FOR LIFE.</h2><p>We believe an accessory should do more than look the part. It should deliver reliable performance, feel right in your hands and earn its place in your everyday carry.</p><div className="bench-points"><div><BatteryCharging/><span><b>POWER THAT PERFORMS</b><small>Charging essentials selected for dependable everyday use.</small></span></div><div><ShieldCheck/><span><b>QUALITY, FIRST</b><small>We put usefulness and reliability ahead of the noise.</small></span></div><div><Headphones/><span><b>MADE TO FIT YOUR DAY</b><small>Thoughtful accessories for how you live, work and move.</small></span></div></div></div></section>

    <section id="story" className="standard-section"><div className="standard-top"><p className="kicker"><span className="blue-dot"/> THE FULUS POINT OF VIEW</p><span>02 / OUR STANDARD</span></div><h2>LESS NOISE.<br/><span>MORE SIGNAL.</span></h2><div className="standard-bottom"><p>Technology is part of almost everything we do. The accessories around it should make life simpler, not more complicated. That is the standard we are building FULUS around.</p><a href="#collection" className="circle-link">EXPLORE THE<br/>COLLECTION <ArrowUpRight size={20}/></a></div></section>



    <footer className="store-footer"><div className="footer-top"><a className="wordmark" href="#top"><span className="wordmark-symbol">F</span><span>FULUS<small>POWER YOUR EVERYDAY</small></span></a><div className="footer-links"><a href="#collection">COLLECTION</a><a href="#bench">OUR STANDARD</a>{settings.whatsapp_number ? <a href={"https://wa.me/" + settings.whatsapp_number.replace(/\\D/g, "")} target="_blank" rel="noreferrer">WHATSAPP</a> : settings.support_email ? <a href={"mailto:" + settings.support_email}>EMAIL US</a> : <a href="#collection">CONTACT</a>}</div><a className="back-top" href="#top">BACK TO TOP <ArrowUpRight size={14}/></a></div><div className="footer-word">FULUS<span>.</span></div><div className="footer-bottom"><span>© {new Date().getFullYear()} FULUS. ALL RIGHTS RESERVED.</span><span>QUALITY / TRUST / TECHNOLOGY / COMMERCE</span><a href="/admin/login">ADMIN ACCESS ↗</a></div></footer>
    <div className="grain-layer"/>

    {cartOpen && <div className="drawer-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setCartOpen(false); }}><aside className="cart-drawer"><div className="drawer-head"><div><p className="kicker">YOUR SELECTION</p><h2>THE BAG <span>({count})</span></h2></div><button className="icon-button" onClick={() => setCartOpen(false)} aria-label="Close bag"><X/></button></div>{orderConfirmation ? <div className="cart-confirmation"><div className="empty-icon"><Check size={26}/></div><p className="kicker">ORDER RECEIVED</p><h3>THANK YOU.</h3><p>Your order request has been recorded. Our team will confirm delivery and payment arrangements with you.</p><strong>{orderConfirmation.order_number}</strong><span>{money(Number(orderConfirmation.total_amount))}</span><a className="button-blue full-button" href="/track-order">TRACK YOUR ORDER <ArrowUpRight size={15}/></a><button className="text-link" onClick={() => { setOrderConfirmation(null); setCartOpen(false); }}>CONTINUE SHOPPING</button></div> : cart.length ? <><div className="cart-lines">{cart.map((line) => <div className="cart-line" key={line.product.id}><div className="cart-thumb">{line.product.image_url ? <img src={line.product.image_url} alt=""/> : <Zap/>}</div><div className="cart-line-info"><b>{line.product.name}</b><span>{money(line.product.price)}</span><div className="quantity-control"><button onClick={() => change(line.product.id, -1)} aria-label="Decrease quantity"><Minus size={12}/></button><span>{line.quantity}</span><button onClick={() => change(line.product.id, 1)} aria-label="Increase quantity"><Plus size={12}/></button></div></div><strong>{money(line.product.price * line.quantity)}</strong></div>)}</div><div className="cart-summary">
        <div><span>ESTIMATED TOTAL</span><strong>{money(total)}</strong></div>
        <p>Submit your order request. FULUS will confirm availability, delivery and payment arrangements before fulfilment.</p>
        <form className="checkout-form" onSubmit={placeOrder}>
          <label className="block text-xs text-mute">FULL NAME<input className="field mt-2" value={customerName} onChange={(event) => setCustomerName(event.target.value)} minLength={2} maxLength={120} autoComplete="name" required /></label>
          <label className="block text-xs text-mute mt-4">PHONE NUMBER<input className="field mt-2" type="tel" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} maxLength={24} autoComplete="tel" required /></label>
          <label className="block text-xs text-mute mt-4">EMAIL (OPTIONAL)<input className="field mt-2" type="email" value={customerEmail} onChange={(event) => setCustomerEmail(event.target.value)} maxLength={254} autoComplete="email" /></label>
          {checkoutError && <p role="alert" className="text-xs text-red-300 mt-3">{checkoutError}</p>}
          <button className="button-blue full-button mt-5" type="submit" disabled={checkoutBusy}>{checkoutBusy ? "SUBMITTING…" : "PLACE ORDER REQUEST"} <ArrowUpRight size={15}/></button>
        </form>
      </div></> : <div className="cart-empty"><ShoppingBag size={34}/><h3>Your bag is waiting.</h3><p>Explore the collection and add something useful.</p><button className="button-blue" onClick={() => { setCartOpen(false); document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" }); }}>EXPLORE COLLECTION <ArrowRight size={15}/></button></div>}</aside></div>}
    {activeProduct && <div className="quickview-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setActiveProduct(null); }}><div className="quickview"><button className="quickview-close icon-button" onClick={() => setActiveProduct(null)} aria-label="Close product"><X/></button><div className="quickview-image">{activeProduct.image_url ? <img src={activeProduct.image_url} alt={activeProduct.name}/> : <div className="product-placeholder"><Zap size={56}/></div>}</div><div className="quickview-copy"><p className="kicker">{activeProduct.category || "FULUS ESSENTIAL"}</p><h2>{activeProduct.name}</h2><p>{activeProduct.description || "A carefully selected everyday essential from FULUS."}</p><strong>{money(activeProduct.price)}</strong><button className="button-blue" onClick={() => add(activeProduct)}>ADD TO BAG <Plus size={15}/></button></div></div></div>}
  </main>;
}
