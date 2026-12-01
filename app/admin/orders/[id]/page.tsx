import { requireFulusAdmin } from "@/lib/data";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, PackageCheck } from "lucide-react";

async function updateOrder(form: FormData) {
  "use server";
  const supabase = await requireFulusAdmin();
  const id = String(form.get("id") || "");
  const status = String(form.get("status") || "");
  const paymentStatus = String(form.get("payment_status") || "");

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    throw new Error("Invalid order.");
  }
  if (!["new", "processing", "ready", "shipped", "completed", "cancelled"].includes(status) ||
      !["pending", "paid", "failed", "refunded"].includes(paymentStatus)) {
    throw new Error("Choose a valid order and payment status.");
  }

  const { error } = await supabase.rpc("fulus_update_order", {
    p_order_id: id,
    p_status: status,
    p_payment_status: paymentStatus,
  });

  if (error) throw new Error(error.message);
  redirect("/admin/orders/" + id + "?saved=1");
}

export default async function OrderDetail({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const supabase = await requireFulusAdmin();
  const { data: order, error } = await supabase
    .from("fulus_orders")
    .select("*,items:fulus_order_items(*)")
    .eq("id", id)
    .maybeSingle();

  if (error || !order) notFound();

  return <>
    <Link href="/admin/orders" className="text-xs text-mute flex items-center gap-2 mb-7"><ArrowLeft size={14}/> Back to orders</Link>
    <p className="eyebrow">ORDER FULFILMENT</p>
    <h1 className="font-display text-6xl uppercase mt-2">{order.order_number}<span className="text-blue">.</span></h1>
    {query.saved === "1" && <p className="text-sm text-blue2 mt-4">Order updated successfully.</p>}
    <div className="grid lg:grid-cols-[1fr_340px] gap-5 mt-8">
      <section className="panel p-6">
        <h2 className="font-display text-3xl uppercase mb-4">Customer & items</h2>
        <p className="text-sm">{order.customer_name}</p>
        <p className="text-xs text-mute mt-1">{order.phone} · {order.email || "No email"}</p>
        <div className="mt-6 border-t border-line">
          {(order.items || []).map((item: { id: string; product_name: string; quantity: number; unit_price: number }) =>
            <div key={item.id} className="flex justify-between py-4 border-b border-line text-sm">
              <span>{item.product_name} × {item.quantity}</span>
              <span>₦{(Number(item.unit_price) * item.quantity).toLocaleString("en-NG")}</span>
            </div>
          )}
        </div>
        <div className="flex justify-between mt-5 font-semibold"><span>Order total</span><span>₦{Number(order.total_amount).toLocaleString("en-NG")}</span></div>
        <div className="mt-6 rounded-xl border border-line p-4 flex gap-3 items-start">
          <PackageCheck size={17} className="text-blue2 mt-0.5"/>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider">Inventory {order.inventory_adjusted ? "reserved" : "released"}</p>
            <p className="text-xs text-mute mt-1">
              {order.inventory_adjusted
                ? "Stock was reserved when this order was placed. Cancelling the order releases the reserved quantities."
                : "Inventory is no longer reserved for this order."}
            </p>
          </div>
        </div>
      </section>
      <form action={updateOrder} className="panel p-6 h-fit">
        <input type="hidden" name="id" value={order.id}/>
        <p className="eyebrow">UPDATE STATUS</p>
        <label className="block text-xs text-mute mt-5">ORDER STATUS
          <select name="status" defaultValue={order.status} className="field mt-2" disabled={order.status === "cancelled"}>
            {["new", "processing", "ready", "shipped", "completed", "cancelled"].map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
          {order.status === "cancelled" && <input type="hidden" name="status" value="cancelled"/>}
        </label>
        <label className="block text-xs text-mute mt-5">PAYMENT STATUS
          <select name="payment_status" defaultValue={order.payment_status} className="field mt-2">
            {["pending", "paid", "failed", "refunded"].map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <p className="text-[11px] text-mute mt-4">
          Stock is reserved immediately when an order is placed. Cancelling restores reserved quantities once. Cancelled orders cannot be reopened.
        </p>
        <button className="btn-primary w-full mt-6"><Save size={14}/> {order.status === "cancelled" ? "UPDATE PAYMENT" : "SAVE ORDER"}</button>
      </form>
    </div>
  </>;
}
