import { requireFulusAdmin, validateProductImage } from "@/lib/data";
import { redirect } from "next/navigation";

async function createProduct(form: FormData) {
  "use server";

  const supabase = await requireFulusAdmin();
  const name = String(form.get("name") || "").trim();
  const slug = String(form.get("slug") || "").trim().toLowerCase();
  const price = Number(form.get("price"));
  const stock = Number(form.get("stock_quantity") || 0);
  const category = String(form.get("category") || "Accessories").trim() || "Accessories";
  const sku = String(form.get("sku") || "").trim() || null;
  const description = String(form.get("description") || "").trim();
  const status = String(form.get("status") || "draft");
  const image = form.get("image");

  if (name.length < 2 || name.length > 160 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error("Enter a product name and a valid URL slug.");
  }
  if (!Number.isFinite(price) || price < 0 || price > 1_000_000_000 ||
      !Number.isInteger(stock) || stock < 0 || stock > 2_000_000_000) {
    throw new Error("Check the product price and stock quantity.");
  }
  if (category.length > 80 || (sku && sku.length > 80) || description.length > 5000) {
    throw new Error("One or more product fields are too long.");
  }
  if (!["draft", "active"].includes(status)) {
    throw new Error("Choose a valid product status.");
  }

  let imageUrl: string | null = null;
  let uploadedPath: string | null = null;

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

  const { error } = await supabase.from("fulus_products").insert({
    name,
    slug,
    price,
    stock_quantity: stock,
    category,
    sku,
    description,
    status,
    featured: form.get("featured") === "on",
    image_url: imageUrl,
  });

  if (error) {
    if (uploadedPath) await supabase.storage.from("fulus-product-images").remove([uploadedPath]);
    if (error.code === "23505") throw new Error("A product with this slug or SKU already exists.");
    throw new Error("The product could not be saved. Check the details and try again.");
  }

  redirect("/admin/products");
}

export default async function NewProduct() {
  await requireFulusAdmin();

  return <>
    <p className="eyebrow">CATALOGUE CONTROL</p>
    <h1 className="font-display text-6xl uppercase mt-2 mb-8">Add product<span className="text-blue">.</span></h1>
    <form action={createProduct} encType="multipart/form-data" className="panel p-6 max-w-3xl grid sm:grid-cols-2 gap-5">
      <label className="text-xs text-mute">PRODUCT NAME<input name="name" required minLength={2} maxLength={160} className="field mt-2"/></label>
      <label className="text-xs text-mute">URL SLUG<input name="slug" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={180} className="field mt-2"/><small className="block mt-1 opacity-60">Lowercase letters, numbers and hyphens.</small></label>
      <label className="text-xs text-mute">PRICE (NGN)<input name="price" type="number" min="0" max="1000000000" step="0.01" required className="field mt-2"/></label>
      <label className="text-xs text-mute">STOCK QUANTITY<input name="stock_quantity" type="number" min="0" step="1" defaultValue="0" className="field mt-2"/></label>
      <label className="text-xs text-mute">CATEGORY<input name="category" maxLength={80} defaultValue="Accessories" className="field mt-2"/></label>
      <label className="text-xs text-mute">SKU<input name="sku" maxLength={80} className="field mt-2"/></label>
      <label className="text-xs text-mute sm:col-span-2">DESCRIPTION<textarea name="description" rows={4} maxLength={5000} className="field mt-2"/></label>
      <label className="text-xs text-mute">PUBLISH STATUS<select name="status" className="field mt-2"><option value="draft">Draft</option><option value="active">Active</option></select></label>
      <label className="flex items-center gap-3 text-xs text-mute pt-7"><input type="checkbox" name="featured"/> Feature on storefront</label>
      <label className="text-xs text-mute sm:col-span-2">PRODUCT IMAGE (JPG, PNG OR WEBP · MAX 5 MB)<input name="image" type="file" accept="image/png,image/jpeg,image/webp" className="field mt-2"/></label>
      <div className="sm:col-span-2 flex justify-end"><button className="btn-primary">SAVE PRODUCT</button></div>
    </form>
  </>;
}
