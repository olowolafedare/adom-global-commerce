import Link from "next/link";
import { formatPrice } from "@/lib/catalog";
import { requireUser } from "@/lib/auth";
import { getCustomerWishlist, removeFromWishlist } from "@/lib/account";
import { SiteHeader } from "@/components/SiteHeader";
import { listCategories } from "@/lib/catalog";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: "My Wishlist" };
}

async function WishlistContent({ userId }: { userId: string }) {
  const wishlist = await getCustomerWishlist(userId);
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-[#183B27]">My Wishlist</h1>
      {wishlist.length ? (
        <div className="mt-6 grid gap-4 md:grid-cols-3 lg:grid-cols-4">
          {wishlist.map((item) => (
            <article key={item.product_id} className="group flex flex-col overflow-hidden rounded-2xl border border-[#DCE4D9] bg-white shadow-sm hover:shadow-md">
              <Link href={`/product/${item.product_id}`} className="block">
                {item.image ? (
                  <img src={item.image} alt={item.name} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                ) : (
                  <div className="aspect-[4/3] w-full flex items-center justify-center bg-[#EAF2E8]">
                    <span className="text-emerald-700">No image</span>
                  </div>
                )}
              </Link>
              <div className="flex flex-1 flex-col gap-2 p-4">
                <p className="text-xs font-medium text-emerald-700">{item.seller}</p>
                <Link href={`/product/${item.product_id}`} className="line-clamp-2 font-semibold text-[#183B27] group-hover:text-emerald-800">
                  {item.name}
                </Link>
                <div className="mt-auto flex items-end justify-between pt-1">
                  <span className="text-lg font-bold text-[#183B27]">{formatPrice(Number(item.price))}</span>
                  <form action="/api/wishlist/remove" method="POST" className="inline">
                    <input type="hidden" name="productId" value={item.product_id} />
                    <button type="submit" className="text-sm font-semibold text-red-600 hover:underline" aria-label="Remove from wishlist">
                      Remove
                    </button>
                  </form>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-12 text-center">
          <p className="text-[#6A7D70]">Your wishlist is empty.</p>
          <Link href="/search" className="mt-4 inline-block rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800">
            Browse products
          </Link>
        </div>
      )}
    </div>
  );
}

export default async function WishlistPage() {
  const user = await requireUser("/account/wishlist");
  const [isSeller, categories] = await Promise.all([
    query(`select 1 as one from seller_members where user_id = $1 and is_active = true limit 1`, [user.id]).then(r => r.length > 0).catch(() => false),
    listCategories().catch(() => []),
  ]);

  return (
    <>
      <SiteHeader user={{ id: user.id, name: user.name, email: user.email, role: user.role }} isSeller={isSeller} categories={categories} />
      <main className="flex-1">
        <WishlistContent userId={user.id} />
      </main>
    </>
  );
}