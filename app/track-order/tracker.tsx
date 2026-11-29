"use client";

import { FormEvent, useState } from "react";
import { Search, PackageCheck, Clock3, Truck, CheckCircle2, XCircle } from "lucide-react";

type TrackedOrder = {
  order_number: string; status: string; payment_status: string; total_amount: number;
  created_at: string; updated_at: string;
  items: { product_name: string; quantity: number; unit_price: number }[];
};

const steps = ["new", "processing", "ready", "shipped", "completed"];
const labels: Record<string, string> = {
  new: "Order received", processing: "Preparing your order", ready: "Ready for dispatch",
  shipped: "On the way", completed: "Completed", cancelled: "Cancelled",
};

export default function OrderTracker() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function track(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError(""); setOrder(null);
    try {
      const response = await fetch("/api/store/track-order", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_number: orderNumber, phone }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to find your order.");
      setOrder(result.order);
    } catch (e) { setError(e instanceof Error ? e.message : "Please try again."); }
    finally { setLoading(false); }
  }

  const currentStep = order ? steps.indexOf(order.status) : -1;
  const cancelled = order?.status === "cancelled";

  return <div className="grid lg:grid-cols-[.8fr_1.2fr] gap-6 items-start">
    <form onSubmit={track} className="panel p-6 md:p-8">
      <p className="eyebrow">ORDER LOOKUP</p>
      <h2 className="font-display text-3xl uppercase mt-2">Find your order</h2>
      <p className="text-xs text-mute mt-2 leading-6">Enter the FULUS order reference from your confirmation and the phone number used at checkout.</p>
      <label className="block text-xs text-mute mt-7">ORDER REFERENCE
        <input className="field mt-2 uppercase" value={orderNumber} onChange={e=>setOrderNumber(e.target.value.toUpperCase())} placeholder="FUL-XXXXXXXXXX" required maxLength={14}/>
      </label>
      <label className="block text-xs text-mute mt-5">PHONE NUMBER
        <input className="field mt-2" type="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Phone used at checkout" required maxLength={24}/>
      </label>
      {error && <p role="alert" className="text-xs text-red-300 mt-4">{error}</p>}
      <button className="btn-primary w-full mt-6" disabled={loading}><Search size={15}/>{loading?"LOOKING UP…":"TRACK ORDER"}</button>
      <p className="text-[10px] text-mute mt-4 leading-5">Your order details are only shown when both details match our records.</p>
    </form>
    <section className="panel p-6 md:p-8 min-h-[300px]">
      {!order ? <div className="h-full min-h-[250px] grid place-items-center text-center"><div><PackageCheck size={34} className="text-blue2 mx-auto mb-4"/><p className="font-display text-2xl uppercase">Your order, in view.</p><p className="text-xs text-mute mt-2">Enter your details to see the latest fulfilment update.</p></div></div> : <>
        <div className="flex flex-wrap justify-between gap-3 items-start"><div><p className="eyebrow">ORDER STATUS</p><h2 className="font-display text-3xl mt-2">{order.order_number}</h2><p className="text-xs text-mute mt-1">Placed {new Date(order.created_at).toLocaleString("en-NG")}</p></div><span className="text-[10px] uppercase tracking-widest px-3 py-2 rounded-full border border-blue/30 text-blue2">{labels[order.status] || order.status}</span></div>
        {cancelled ? <div className="mt-8 p-4 rounded-xl border border-red-400/20 bg-red-400/[.05] flex gap-3"><XCircle className="text-red-300" size={20}/><div><p className="text-sm">This order was cancelled.</p><p className="text-xs text-mute mt-1">Please contact FULUS if you need further assistance.</p></div></div> : <div className="mt-9 space-y-5">{steps.map((step,index)=>{const done=index<=currentStep;const Icon=index===0?PackageCheck:index===3?Truck:index===4?CheckCircle2:Clock3;return <div key={step} className="flex gap-4 items-center"><div className={"w-9 h-9 rounded-full grid place-items-center border "+(done?"border-blue/50 bg-blue/10 text-blue2":"border-line text-mute")}><Icon size={16}/></div><div className="flex-1"><p className={"text-sm "+(done?"":"text-mute")}>{labels[step]}</p></div><span className={"w-2 h-2 rounded-full "+(done?"bg-blue":"bg-white/10")}/></div>})}</div>}
        <div className="border-t border-line mt-8 pt-5"><div className="flex justify-between text-xs"><span className="text-mute">Payment</span><span className="uppercase">{order.payment_status}</span></div><div className="flex justify-between mt-3"><span className="text-xs text-mute">Order total</span><strong>₦{Number(order.total_amount).toLocaleString("en-NG")}</strong></div></div>
        <div className="border-t border-line mt-5 pt-4"><p className="eyebrow mb-3">ITEMS IN THIS ORDER</p>{(order.items||[]).map((item,index)=><div key={index} className="flex justify-between gap-4 text-xs py-2"><span>{item.product_name} × {item.quantity}</span><span>₦{(Number(item.unit_price)*item.quantity).toLocaleString("en-NG")}</span></div>)}</div>
      </>}
    </section>
  </div>;
}
