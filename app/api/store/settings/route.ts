import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("fulus_store_settings")
    .select("store_name,support_email,whatsapp_number,currency")
    .eq("id", 1)
    .maybeSingle();

  if (error || !data) {
    return Response.json({ store_name: "FULUS", support_email: null, whatsapp_number: null, currency: "NGN" }, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  }

  return Response.json(data, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
