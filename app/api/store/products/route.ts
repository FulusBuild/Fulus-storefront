import { getPublicProducts } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  const products = await getPublicProducts();
  return Response.json(products, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
