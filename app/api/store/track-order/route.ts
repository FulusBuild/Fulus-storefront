import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch {
    return Response.json({ error: "Enter your order reference and phone number." }, { status: 400 });
  }
  if (!body || typeof body !== "object") return Response.json({ error: "Invalid tracking details." }, { status: 400 });
  const data = body as Record<string, unknown>;
  const orderNumber = typeof data.order_number === "string" ? data.order_number.trim().toUpperCase() : "";
  const phone = typeof data.phone === "string" ? data.phone.trim() : "";
  if (!/^FUL-[A-F0-9]{10}$/.test(orderNumber) || phone.replace(/\D/g, "").length < 7 || phone.replace(/\D/g, "").length > 16) {
    return Response.json({ error: "Check the order reference and phone number, then try again." }, { status: 400 });
  }
  const supabase = await createClient();
  const { data: matches, error } = await supabase.rpc("fulus_track_order", {
    p_order_number: orderNumber,
    p_phone: phone,
  });
  if (error) {
    const rateLimited = error.message.includes("FULUS_RATE_LIMIT");
    if (!rateLimited) console.error("FULUS order tracking failed:", error.message);
    return Response.json({
      error: rateLimited
        ? "Too many tracking attempts. Please wait 15 minutes before trying again."
        : "Order tracking is temporarily unavailable. Please try again.",
    }, {
      status: rateLimited ? 429 : 503,
      headers: { "Cache-Control": "no-store", ...(rateLimited ? { "Retry-After": "900" } : {}) },
    });
  }
  if (!Array.isArray(matches) || !matches[0]) {
    return Response.json({ error: "We couldn't find an order matching those details." }, { status: 404 });
  }
  return Response.json({ order: matches[0] }, { headers: { "Cache-Control": "no-store, max-age=0" } });
}
