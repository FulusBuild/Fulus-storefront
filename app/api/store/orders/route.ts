import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Please check the order details and try again." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "Invalid order details." }, { status: 400 });
  }

  const data = body as Record<string, unknown>;
  const customerName = typeof data.customer_name === "string" ? data.customer_name.trim() : "";
  const phone = typeof data.phone === "string" ? data.phone.trim() : "";
  const email = typeof data.email === "string" ? data.email.trim() : "";
  const items = Array.isArray(data.items) ? data.items : [];

  if (customerName.length < 2 || customerName.length > 120) {
    return Response.json({ error: "Enter your full name." }, { status: 400 });
  }
  if (phone.replace(/\D/g, "").length < 7 || phone.replace(/\D/g, "").length > 16) {
    return Response.json({ error: "Enter a valid phone number." }, { status: 400 });
  }
  if (email.length > 254 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (items.length < 1 || items.length > 30 || items.some((item) =>
    !item || typeof item !== "object" ||
    typeof (item as Record<string, unknown>).product_id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test((item as Record<string, string>).product_id) ||
    !Number.isInteger((item as Record<string, unknown>).quantity) ||
    Number((item as Record<string, unknown>).quantity) < 1 ||
    Number((item as Record<string, unknown>).quantity) > 20
  )) {
    return Response.json({ error: "Your shopping bag contains invalid items. Please refresh and try again." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: order, error } = await supabase.rpc("fulus_place_order", {
    p_customer_name: customerName,
    p_phone: phone,
    p_email: email || null,
    p_items: items,
  });

  if (error || !Array.isArray(order) || !order[0]) {
    console.error("FULUS order placement failed:", error?.message);
    const outOfStock = Boolean(error?.message?.includes("no longer available"));
    const rateLimited = Boolean(error?.message?.includes("FULUS_RATE_LIMIT"));
    return Response.json({
      error: rateLimited
        ? "Too many order requests. Please wait a little before trying again."
        : outOfStock
          ? "A product in your bag is no longer available or has insufficient stock. Refresh the catalogue and try again."
          : "Order submission is temporarily unavailable. Please try again shortly.",
    }, {
      status: rateLimited ? 429 : outOfStock ? 409 : 503,
      headers: { "Cache-Control": "no-store", ...(rateLimited ? { "Retry-After": "3600" } : {}) },
    });
  }

  return Response.json({
    success: true,
    order: {
      id: order[0].order_id,
      order_number: order[0].order_number,
      total_amount: Number(order[0].total_amount),
    },
  }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
