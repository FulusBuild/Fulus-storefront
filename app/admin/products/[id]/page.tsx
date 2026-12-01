import { requireFulusAdmin, validateProductImage } from "@/lib/data";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save } from "lucide-react";

async function updateProduct(form: FormData) {
  "use server";

  const supabase = await requireFulusAdmin();
  const id = String(form.get("id") || "");
  const name = String(form.get("name") || "").trim();
  const slug = String(form.get("slug") || "").trim().toLowerCase();
  const description = String(form.get("description") || "").trim();
  const category = String(form.get("category") || "Accessories").trim() || "Accessories";
  const sku = String(form.get("sku") || "").trim() || null;
  const price = Number(form.get("price"));
  const stock = Number(form.get("stock_quantity"));
  const status = String(form.get("status") || "");
  const image = form.get("image");

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    throw new Error("Invalid product.");
  }
  if (name.length < 2 || name.length > 160 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error("Enter a product name and valid URL slug.");
  }
  if (!Number.isFinite(price) || price < 0 || price > 1_000_000_000 ||
      !Number.isInteger(stock) || stock < 0 || stock > 2_000_000_000) {
    throw new Error("Check the product price and stock quantity.");
  }
  if (category.length > 80 || (sku && sku.length > 80) || description.length > 5000 ||
      !["draft", "active", "archived"].includes(status)) {
    throw new Error("Check the product details and publish status.");
  }

  let uploadedPath: string | null = null;
  let imageUrl: string | undefined;

  if (image instanceof File && image.size > 0) {
    const validated = await validateProductImage(image);
    uploadedPath = slug + "/" + crypto.randomUUID() + "." + validated.extension;

    const { error: uploadError } = await supabase.storage
      .from("fulus-product-images")
      .upload(uploadedPath, image, {
        contentType: validated.contentType,
        upsert: false,
      });

    if (uploadError) throw new Error("The product image could not be uploaded.");
    imageUrl = supabase.storage.from("fulus-product-images").getPublicUrl(uploadedPath).data.publicUrl;
  }

  const patch: Record<string, unknown> = {
    name,
    slug,
    description,
    category,
    sku,
    price,
    stock_quantity: stock,
    status,
    featured: form.get("featured") === "on",
  };
  if (imageUrl) patch.image_url = imageUrl;

  const { error } = await supabase.from("fulus_products").update(patch).eq("id", id);
  if (error) {
    if (uploadedPath) await supabase.storage.from("fulus-product-images").remove([uploadedPath]);
    if (error.code === "23505") throw new Error("A product with this slug or SKU already exists.");
    throw new Error("The product could not be updated. Check the details and try again.");
  }

  redirect("/admin/products");
}

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await requireFulusAdmin();
  const { data: product, error } = await supabase
    .from("fulus_products")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !product) notFound();

  return <>
    <Link href="/admin/products" className="text-xs text-mute flex items-center gap-2 mb-7"><ArrowLeft size={14}/> Back to products</Link>
    <p className="eyebrow">PRODUCT MANAGEMENT</p>
    <h1 className="font-display text-6xl uppercase mt-2 mb-8">Edit product<span className="text-blue">.</span></h1>
    <form action={updateProduct} encType="multipart/form-data" className="panel p-6 max-w-3xl grid sm:grid-cols-2 gap-5">
      <input type="hidden" name="id" value={product.id}/>
      <label className="text-xs text-mute">PRODUCT NAME<input name="name" required minLength={2} maxLength={160} defaultValue={product.name} className="field mt-2"/></label>
      <label className="text-xs text-mute">URL SLUG<input name="slug" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={180} defaultValue={product.slug} className="field mt-2"/></label>
      <label className="text-xs text-mute">PRICE (NGN)<input name="price" type="number" min="0" max="1000000000" step="0.01" required defaultValue={product.price} className="field mt-2"/></label>
      <label className="text-xs text-mute">STOCK QUANTITY<input name="stock_quantity" type="number" min="0" defaultValue={product.stock_quantity} className="field mt-2"/></label>
      <label className="text-xs text-mute">CATEGORY<input name="category" maxLength={80} defaultValue={product.category} className="field mt-2"/></label>
      <label className="text-xs text-mute">SKU<input name="sku" maxLength={80} defaultValue={product.sku || ""} className="field mt-2"/></label>
      <label className="text-xs text-mute sm:col-span-2">DESCRIPTION<textarea name="description" rows={4} maxLength={5000} defaultValue={product.description || ""} className="field mt-2"/></label>
      <label className="text-xs text-mute">PUBLISH STATUS<select name="status" defaultValue={product.status} className="field mt-2"><option value="draft">Draft</option><option value="active">Active</option><option value="archived">Archived</option></select></label>
      <label className="flex items-center gap-3 text-xs text-mute pt-7"><input type="checkbox" name="featured" defaultChecked={product.featured}/> Feature on storefront</label>
      <label className="text-xs text-mute sm:col-span-2">PRODUCT IMAGE (JPG, PNG OR WEBP · MAX 5 MB)<input name="image" type="file" accept="image/png,image/jpeg,image/webp" className="field mt-2"/></label>
      {product.image_url && <div className="sm:col-span-2"><img src={product.image_url} alt={product.name} className="w-32 h-32 object-contain bg-black rounded-xl"/></div>}
      <div className="sm:col-span-2 flex justify-end"><button className="btn-primary"><Save size={14}/> SAVE CHANGES</button></div>
    </form>
  </>;
}
