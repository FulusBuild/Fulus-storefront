import { requireFulusAdmin } from "@/lib/data";
import { redirect } from "next/navigation";
import { Save } from "lucide-react";

async function saveSettings(form: FormData) {
  "use server";
  const supabase = await requireFulusAdmin();
  const storeName = String(form.get("store_name") || "FULUS").trim();
  const supportEmail = String(form.get("support_email") || "").trim();
  const whatsapp = String(form.get("whatsapp_number") || "").trim();

  if (storeName.length < 2 || storeName.length > 80) throw new Error("Enter a valid store name.");
  if (supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) {
    throw new Error("Enter a valid support email address.");
  }
  if (whatsapp && whatsapp.replace(/\D/g, "").length < 7) {
    throw new Error("Enter a valid WhatsApp number with country code.");
  }

  const { error } = await supabase.from("fulus_store_settings").update({
    store_name: storeName,
    support_email: supportEmail || null,
    whatsapp_number: whatsapp || null,
    currency: "NGN",
    updated_at: new Date().toISOString(),
  }).eq("id", 1);
  if (error) throw new Error(error.message);
  redirect("/admin/settings?saved=1");
}

export default async function Settings({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const supabase = await requireFulusAdmin();
  const { data } = await supabase.from("fulus_store_settings").select("*").eq("id", 1).maybeSingle();
  const params = await searchParams;

  return <>
    <p className="eyebrow">STORE CONFIGURATION</p>
    <h1 className="font-display text-6xl uppercase mt-2">Settings<span className="text-blue">.</span></h1>
    <p className="text-sm text-mute mt-2">Manage the public contact details customers use to reach FULUS.</p>
    <form action={saveSettings} className="panel p-6 mt-8 max-w-2xl grid gap-5">
      {params.saved === "1" && <p className="text-sm text-blue2 border border-blue/20 bg-blue/[.06] rounded-lg p-3">Store settings saved successfully.</p>}
      <label className="text-xs text-mute">STORE NAME<input name="store_name" required maxLength={80} defaultValue={data?.store_name || "FULUS"} className="field mt-2"/></label>
      <label className="text-xs text-mute">SUPPORT EMAIL<input name="support_email" type="email" defaultValue={data?.support_email || ""} placeholder="support@fulus..." className="field mt-2"/></label>
      <label className="text-xs text-mute">WHATSAPP NUMBER<input name="whatsapp_number" type="tel" defaultValue={data?.whatsapp_number || ""} placeholder="2348012345678" className="field mt-2"/><small className="block mt-1 opacity-60">Include country code, for example 234…</small></label>
      <div className="flex items-center justify-between gap-4 border-t border-line pt-5"><p className="text-xs text-mute">Store currency: Nigerian Naira (NGN)</p><button className="btn-primary"><Save size={14}/> SAVE SETTINGS</button></div>
    </form>
    <div className="mt-5 rounded-xl border border-blue/20 bg-blue/[.06] p-5 max-w-2xl">
      <p className="eyebrow">PAYMENTS & DELIVERY</p>
      <p className="text-sm text-mute mt-2">Online payment collection and delivery pricing are not enabled. Orders are requests for the FULUS team to confirm availability, delivery and payment arrangements.</p>
    </div>
  </>;
}
