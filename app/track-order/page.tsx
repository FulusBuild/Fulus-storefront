import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import OrderTracker from "./tracker";

export const metadata = { title: "Track your order | FULUS" };

export default function TrackOrderPage() {
  return <main className="min-h-screen bg-bg text-ink px-5 py-8 md:px-10 md:py-12">
    <div className="max-w-6xl mx-auto">
      <Link href="/" className="text-xs text-mute flex items-center gap-2 mb-12"><ArrowLeft size={14}/> Back to FULUS</Link>
      <p className="eyebrow">FULUS CUSTOMER CARE</p>
      <h1 className="font-display text-6xl md:text-7xl uppercase mt-3 mb-4">Track your order<span className="text-blue">.</span></h1>
      <p className="text-sm text-mute mb-9 max-w-xl">Stay updated from the moment your order is received until it reaches you.</p>
      <OrderTracker/>
      <p className="text-[10px] text-mute text-center mt-10">FULUS · Thoughtful everyday technology.</p>
    </div>
  </main>;
}
