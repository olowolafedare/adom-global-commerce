import { notFound } from "next/navigation";
import Link from "next/link";
import { formatPrice } from "@/lib/catalog";
import { getPublicProduct, listCategories } from "@/lib/catalog";
import { ProductArt } from "@/components/ProductArt";
import { SiteHeader } from "@/components/SiteHeader";
import { query } from "@/lib/db";
import { generateProductSchema, generateBreadcrumbSchema } from "@/lib/structured-data";
import { siteOrigin } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ProductPageProps) {
  const { id } = await params;
  const product = await getPublicProduct(id);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: product.blurb?.slice(0, 160) ?? `View ${product.name} on Adom Global Commerce`,
    openGraph: {
      title: product.name,
      description: product.blurb?.slice(0, 160),
      images: product.image ? [product.image] : [],
      type: "website",
    },
  };
}

async function ProductContent({ product, user }: { product: Awaited<ReturnType<typeof getPublicProduct>>; user: { id: string; name: string | null; email: string | null; role: string } | null }) {
  if (!product) {
    notFound();
  }

  const isSeller = user
    ? await query(`select 1 as one from seller_members where user_id = $1 and is_active = true limit 1`, [user.id]).then(r => r.length > 0).catch(() => false)
    : false;
  const categories = await listCategories().catch(() => []);

  const origin = siteOrigin();
  const productSchema = generateProductSchema({
    name: product.name,
    description: product.blurb,
    image: product.image ? [product.image] : [],
    brand: product.seller,
    sku: product.id,
    price: product.price,
    currency: "NGN",
    availability: product.stock > 0 ? "InStock" : "OutOfStock",
    sellerName: product.seller,
    sellerUrl: `${origin}/seller/${product.seller}`,
    rating: product.rating,
    reviewCount: product.reviews,
    category: product.category,
  });

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: `${origin}/` },
    { name: "Products", url: `${origin}/search` },
    { name: product.name, url: `${origin}/product/${product.id}` },
  ]);

  return (
    <>
      <JsonLd data={productSchema} />
      <JsonLd data={breadcrumbSchema} />
      <SiteHeader user={user ? { id: user.id, name: user.name, email: user.email, role: user.role } : null} isSeller={isSeller} categories={categories} />
      <main className="flex-1">
        <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
          <nav className="flex items-center gap-2 text-sm text-[#6A7D70]" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-emerald-700">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/search" className="hover:text-emerald-700">Products</Link>
            <span aria-hidden="true">/</span>
            <span className="text-[#183B27] truncate max-w-48">{product.name}</span>
          </nav>

          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            <section>
              <ProductArt product={product} className="aspect-square w-full rounded-2xl" />
              {product.specs.length && (
                <dl className="mt-6 grid gap-3 sm:grid-cols-2 text-sm">
                  {product.specs.map((spec, i) => (
                    <div key={i} className="rounded-lg bg-[#EEF0E4] px-3 py-2">
                      <dt className="text-[#6A7D70]">{spec}</dt>
                      <dd className="font-medium">{product.brand || product.model || "—"}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>

            <section className="space-y-6">
              <div>
                <p className="text-sm font-medium text-emerald-700">{product.seller}</p>
                <h1 className="mt-1 text-3xl font-bold text-[#183B27]">{product.name}</h1>
                {product.badge && (
                  <span className="mt-2 inline-block rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-800">
                    {product.badge}
                  </span>
                )}
              </div>

              <div className="flex items-baseline gap-4">
                <span className="text-3xl font-bold text-[#183B27]">{formatPrice(product.price)}</span>
                {product.oldPrice && (
                  <span className="text-xl text-[#91A096] line-through">{formatPrice(product.oldPrice)}</span>
                )}
              </div>

              <p className="text-[#53665A]">{product.blurb}</p>

              {product.condition && (
                <p className="text-sm text-[#6A7D70]">
                  <span className="font-medium">Condition:</span> {product.condition}
                </p>
              )}

              <div className="rounded-xl border border-[#DCE4D9] bg-white p-4">
                <dl className="grid gap-3 sm:grid-cols-2 text-sm">
                  <div>
                    <dt className="text-[#6A7D70]">Stock</dt>
                    <dd className={`font-medium ${product.stock > 0 ? "text-emerald-700" : "text-red-600"}`}>
                      {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6A7D70]">Delivery</dt>
                    <dd className="font-medium text-[#183B27]">
                      {product.deliveryMode === "pickup" ? "Pickup only" : product.deliveryFee ? `₦${product.deliveryFee.toLocaleString()}` : "Calculated at checkout"}
                    </dd>
                  </div>
                  {product.deliveryTime && (
                    <div>
                      <dt className="text-[#6A7D70]">Delivery time</dt>
                      <dd className="font-medium">{product.deliveryTime}</dd>
                    </div>
                  )}
                  {product.warranty && (
                    <div>
                      <dt className="text-[#6A7D70]">Warranty</dt>
                      <dd className="font-medium">{product.warranty}</dd>
                    </div>
                  )}
                </dl>
              </div>

              <AddToCartButton product={product} />

              {product.returnPolicy && (
                <details className="group">
                  <summary className="cursor-pointer font-medium text-[#3E5648]">Return policy</summary>
                  <p className="mt-2 text-sm text-[#53665A]">{product.returnPolicy}</p>
                </details>
              )}
            </section>
          </div>
        </div>

        <section className="mt-16" aria-label="Related products">
          <h2 className="text-xl font-bold text-[#183B27]">You may also like</h2>
          <p className="mt-2 text-[#6A7D70]">Related products will appear here.</p>
        </section>
      </main>
    </>
  );
}

function AddToCartButton({ product }: { product: { id: string; name: string; price: number; stock: number } }) {
  return (
    <form action="/api/cart/add" method="POST" className="mt-6">
      <input type="hidden" name="productId" value={product.id} />
      <button
        type="submit"
        disabled={product.stock <= 0}
        className="w-full sm:w-auto rounded-xl bg-emerald-700 px-8 py-4 text-lg font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-[#D5DECF]"
      >
        {product.stock > 0 ? `Add to cart — ${formatPrice(product.price)}` : "Out of stock"}
      </button>
    </form>
  );
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  const [product, user] = await Promise.all([
    getPublicProduct(id),
    (async () => {
      try {
        const { requireUser } = await import("@/lib/auth");
        return await requireUser(`/product/${id}`);
      } catch {
        return null;
      }
    })(),
  ]);

  return (
    <ProductContent product={product} user={user} />
  );
}