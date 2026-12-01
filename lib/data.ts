import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  category: string | null;
  price: number;
  compare_at_price: number | null;
  sku: string | null;
  stock_quantity: number;
  status: "draft" | "active" | "archived";
  image_url: string | null;
  featured: boolean;
  created_at: string;
};

export type PublicProduct = Pick<
  Product,
  | "id"
  | "name"
  | "slug"
  | "description"
  | "category"
  | "price"
  | "compare_at_price"
  | "image_url"
  | "featured"
  | "status"
  | "created_at"
>;

export type PublicStoreSettings = {
  store_name: string;
  support_email: string | null;
  whatsapp_number: string | null;
  currency: string;
};

export async function getPublicStoreSettings(): Promise<PublicStoreSettings> {
  const fallback: PublicStoreSettings = {
    store_name: "FULUS",
    support_email: null,
    whatsapp_number: null,
    currency: "NGN",
  };

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return fallback;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("fulus_store_settings")
    .select("store_name,support_email,whatsapp_number,currency")
    .eq("id", 1)
    .maybeSingle();

  if (error || !data) {
    if (error) console.error("FULUS public settings query failed:", error.message);
    return fallback;
  }

  return {
    store_name: data.store_name || fallback.store_name,
    support_email: data.support_email,
    whatsapp_number: data.whatsapp_number,
    currency: data.currency || fallback.currency,
  };
}

export type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  phone: string;
  email: string | null;
  total_amount: number;
  status: string;
  payment_status: string;
  inventory_adjusted: boolean;
  created_at: string;
};

export async function requireFulusAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/admin/login");

  const { data: profile, error } = await supabase
    .from("fulus_admin_profiles")
    .select("id,role")
    .eq("id", user.id)
    .maybeSingle();

  if (error || !profile || !["owner", "admin"].includes(profile.role)) {
    redirect("/admin/login?error=unauthorized");
  }

  return supabase;
}

export async function validateProductImage(file: File) {
  if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
    throw new Error("Product images must be no larger than 5 MB.");
  }

  const signatures: Record<string, { extension: string; valid: (bytes: Uint8Array) => boolean }> = {
    "image/jpeg": {
      extension: "jpg",
      valid: (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
    },
    "image/png": {
      extension: "png",
      valid: (bytes) =>
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47 &&
        bytes[4] === 0x0d &&
        bytes[5] === 0x0a &&
        bytes[6] === 0x1a &&
        bytes[7] === 0x0a,
    },
    "image/webp": {
      extension: "webp",
      valid: (bytes) =>
        String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
        String.fromCharCode(...bytes.slice(8, 12)) === "WEBP",
    },
  };

  const signature = signatures[file.type];
  if (!signature) throw new Error("Use a genuine JPG, PNG or WebP image.");

  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (!signature.valid(bytes)) {
    throw new Error("The uploaded image content does not match its file type.");
  }

  return { extension: signature.extension, contentType: file.type };
}

export async function getProducts() {
  const supabase = await requireFulusAdmin();
  const { data, error } = await supabase
    .from("fulus_products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Product[];
}

export async function getOrders() {
  const supabase = await requireFulusAdmin();
  const { data, error } = await supabase
    .from("fulus_orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw error;
  return (data ?? []) as Order[];
}

export async function getPublicProducts(): Promise<PublicProduct[]> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("fulus_products")
    .select("id,name,slug,description,category,price,compare_at_price,image_url,featured,status,created_at")
    .eq("status", "active")
    .order("featured", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(12);

  if (error) {
    console.error("FULUS public catalogue query failed:", error.message);
    return [];
  }

  return (data ?? []) as PublicProduct[];
}
