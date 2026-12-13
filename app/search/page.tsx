import Link from "next/link";
import { formatPrice } from "@/lib/catalog";
import { searchProducts, listCategories } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";
import { SiteHeader } from "@/components/SiteHeader";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

interface SearchPageProps {
  searchParams: Promise<{ q?: string; category?: string; min?: string; max?: string; sort?: string; page?: string }>;
}

export async function metadata({ searchParams }: SearchPageProps) {
  const { q, category } = await searchParams;
  return {
    title: q ? `Search results for "${q}"` : category ? `Category: ${category}` : "Search products",
    robots: { index: true, follow: true },
  };
}

async function SearchContent({ searchParams }: { searchParams: Awaited<SearchPageProps["searchParams"]> }) {
  const q = searchParams.q ?? "";
  const category = searchParams.category ?? "";
  const minPrice = searchParams.min ? Number(searchParams.min) : undefined;
  const maxPrice = searchParams.max ? Number(searchParams.max) : undefined;
  const sort = searchParams.sort ?? "newest";
  const page = Math.max(1, Number(searchParams.page ?? "1"));
  const limit = 24;
  const offset = (page - 1) * limit;

  const [results, categories, user] = await Promise.all([
    searchProducts({ q, category, minPrice, maxPrice, sort, limit, offset }),
    listCategories().catch(() => []),
    (async () => {
      try {
        const { requireUser } = await import("@/lib/auth");
        return await requireUser("/search");
      } catch {
        return null;
      }
    })(),
  ]);

  const isSeller = user
    ? await query(`select 1 as one from seller_members where user_id = $1 and is_active = true limit 1`, [user.id]).then(r => r.length > 0).catch(() => false)
    : false;

  const totalPages = Math.ceil(results.total / limit);

  return (
    <>
      <SiteHeader user={user ? { id: user.id, name: user.name, email: user.email, role: user.role } : null} isSeller={isSeller} categories={categories} />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                {q ? `Results for "${q}"` : category ? `Category: ${category}` : "All products"}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                {results.total} product{results.total !== 1 ? "s" : ""} found
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="sort" className="sr-only">Sort by</label>
              <select
                id="sort"
                name="sort"
                defaultValue={sort}
                onChange={(e) => {
                  const url = new URL(window.location.href);
                  url.searchParams.set("sort", e.target.value);
                  url.searchParams.delete("page");
                  window.location.href = url.toString();
                }}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="newest">Newest</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
                <option value="rating">Top rated</option>
              </select>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {results.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {results.products.length === 0 && (
            <div className="mt-12 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-12 text-center">
              <p className="text-lg font-medium text-slate-700">No products found</p>
              <p className="mt-2 text-slate-500">Try adjusting your search or filters.</p>
            </div>
          )}

          {totalPages > 1 && (
            <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Pagination">
              {page > 1 && (
                <Link
                  href={`/search?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(window.location.search).entries()), page: String(page - 1) }).toString()}`}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
                >
                  Previous
                </Link>
              )}
              <span className="px-4 text-sm text-slate-600">
                Page {page} of {totalPages}
              </span>
              {page < totalPages && (
                <Link
                  href={`/search?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(window.location.search).entries()), page: String(page + 1) }).toString()}`}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
                >
                  Next
                </Link>
              )}
            </nav>
          )}
        </div>
      </main>
    </>
  );
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  return <SearchContent searchParams={params} />;
}