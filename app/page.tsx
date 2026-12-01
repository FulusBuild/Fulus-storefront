import FulusStorefront from "@/components/fulus-storefront";
import { getPublicProducts, getPublicStoreSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [products, settings] = await Promise.all([
    getPublicProducts(),
    getPublicStoreSettings(),
  ]);
  return <FulusStorefront products={products} settings={settings} />;
}
