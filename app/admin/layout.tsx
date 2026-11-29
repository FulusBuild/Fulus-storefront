import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { LayoutDashboard, Package, ShoppingCart, Settings, LogOut, ArrowUpRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return <>{children}</>;
  const { data: profile } = await supabase.from("fulus_admin_profiles").select("id,role,full_name").eq("id", user.id).maybeSingle();
  if (!profile) return <>{children}</>;

  const links = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/products", label: "Products", icon: Package },
    { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ];

  return <div className="fulus-admin min-h-screen bg-bg text-ink md:flex">
    <aside className="admin-rail hidden md:flex w-[250px] shrink-0 flex-col p-5 sticky top-0 h-screen">
      <Link href="/" className="admin-brand mb-14">
        <span className="admin-brand-mark">F</span>
        <span><b>FULUS</b><small>COMMERCE CONTROL</small></span>
      </Link>
      <p className="admin-section-label px-3 mb-3">WORKSPACE / 01</p>
      <nav className="grid gap-1">
        {links.map((item) => <Link key={item.href} href={item.href} className="admin-nav-link"><item.icon size={17}/>{item.label}<ArrowUpRight className="admin-nav-arrow" size={13}/></Link>)}
      </nav>
      <div className="admin-account mt-auto">
        <p className="admin-section-label">SIGNED IN AS</p>
        <p className="text-sm truncate mt-2">{profile.full_name || user.email}</p>
        <form action="/auth/signout" method="post"><button className="admin-signout mt-5"><LogOut size={13}/> Sign out</button></form>
      </div>
      <span className="admin-rail-foot">FULUS / SYSTEM 001</span>
    </aside>
    <div className="min-w-0 flex-1">
      <header className="admin-topbar">
        <div className="md:hidden font-display text-2xl tracking-wider">FULUS <span className="text-blue">/ ADMIN</span></div>
        <p className="hidden md:block admin-section-label">FULUS COMMERCE <span>/</span> CONTROL CENTRE</p>
        <Link href="/" target="_blank" className="admin-store-link">VIEW STOREFRONT <ArrowUpRight size={14}/></Link>
      </header>
      <nav className="admin-mobile-nav md:hidden">
        {links.map((item) => <Link key={item.href} href={item.href}><item.icon size={14}/>{item.label}</Link>)}
        <form action="/auth/signout" method="post"><button>Sign out</button></form>
      </nav>
      <main className="admin-content p-5 md:p-9 max-w-[1500px] mx-auto">{children}</main>
    </div>
  </div>;
}
