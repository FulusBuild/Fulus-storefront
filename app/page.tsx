import FulusStorefront from "@/components/fulus-storefront";
import { getPublicProducts } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function Home() {
  const products = await getPublicProducts();
  return <FulusStorefront products={products} />;
}
