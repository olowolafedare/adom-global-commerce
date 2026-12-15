import type { Metadata } from "next";
import Link from "next/link";
import { getAdminPayments } from "../../lib/admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Payments",
  description: "Central payment records for marketplace orders",
};

const NAV = [
  ["/admin", "Overview"],
  ["/admin/products", "Products"],
  ["/admin/orders", "Orders"],
  ["/admin/sellers", "Sellers"],
  ["/admin/customers", "Customers"],
  ["/admin/commissions", "Commissions"],
  ["/admin/payments", "Payments"],
  ["/admin/payouts", "Payouts"],
  ["/admin/refunds", "Refunds"],
  ["/admin/disputes", "Disputes"],
  ["/admin/categories", "Categories"],
  ["/admin/settings", "Settings"],
] as const;

export default async function AdminPaymentsPage(searchParams: Promise<{ status?: string; page?: string }>) {
  const { status, page } = await searchParams;
  const { payments, total, totalPages } = await getAdminPayments({ status, page });
  const pageNum = Math.max(1, parseInt(page ?? "1", 10));

  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex-1">
        <nav className="border-b border-[#DCE4D9] bg-white" aria-label="Admin navigation">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
            <ul className="flex flex-wrap gap-1 overflow-x-auto pb-2" role="tablist">
              {NAV.map(([href, label]) => (
                <li role="presentation" key={href}>
                  <Link
                    href={href}
                    className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium ${
                      href === "/admin/payments"
                        ? "bg-[#EAF2E8] text-emerald-800"
                        : "text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800"
                    }`}
                    role="tab"
                    aria-selected={href === "/admin/payments" ? true : undefined}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>
        <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-[#183B27]">Payments</h1>
            <p className="mt-1 text-[#6A7D70]">Central payment records collected by Adom for marketplace orders</p>
          </div>

          <form method="get" className="mb-6 flex flex-wrap items-center gap-3">
            <label className="text-sm text-[#53665A]" htmlFor="payment-status">
              Status
            </label>
            <select
              id="payment-status"
              name="status"
              defaultValue={status ?? ""}
              className="rounded-lg border border-[#DCE4D9] bg-white px-3 py-2 text-sm"
            >
              <option value="">All</option>
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
              <option value="reversed">Reversed</option>
            </select>
            <button type="submit" className="rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#065F46]">
              Filter
            </button>
            {status ? (
              <Link href="/admin/payments" className="text-sm font-medium text-[#065F46] hover:underline">
                Clear filter
              </Link>
            ) : null}
          </form>

          {payments.length === 0 ? (
            <div className="rounded-xl border border-[#DCE4D9] bg-white p-12 text-center">
              <p className="text-[#6A7D70]">No payment records found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#DCE4D9] bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E5EDE2] bg-[#F8FAFC] text-[#53665A]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Order</th>
                    <th className="px-4 py-3 font-semibold">Provider</th>
                    <th className="px-4 py-3 font-semibold">Transaction ref</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id} className="border-b border-[#EEF2EA] last:border-0">
                      <td className="px-4 py-3">
                        <Link href={`/admin/orders/${p.order_id}`} className="font-medium text-[#065F46] hover:underline">
                          {p.order_ref ?? p.order_id}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-[#53665A]">{p.provider}</td>
                      <td className="px-4 py-3 text-[#53665A]">{p.transaction_ref}</td>
                      <td className="px-4 py-3 font-medium text-[#183B27]">
                        {p.currency} {p.amount}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-block rounded-full bg-[#EAF2E8] px-2 py-0.5 text-xs font-medium text-emerald-800">{p.status}</span>
                      </td>
                      <td className="px-4 py-3 text-[#53665A]">{new Date(p.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 ? (
            <nav className="mt-6 flex items-center justify-center gap-3" aria-label="Pagination">
              {pageNum > 1 ? (
                <Link
                  href={`/admin/payments?${new URLSearchParams({ ...(status ? { status } : {}), page: String(pageNum - 1) }).toString()}`}
                  className="rounded-lg border border-[#DCE4D9] bg-white px-4 py-2 text-sm font-medium hover:bg-[#EEF0E4]"
                >
                  Previous
                </Link>
              ) : null}
              <span className="text-sm text-[#53665A]">
                Page {pageNum} of {totalPages} ({total} records)
              </span>
              {pageNum < totalPages ? (
                <Link
                  href={`/admin/payments?${new URLSearchParams({ ...(status ? { status } : {}), page: String(pageNum + 1) }).toString()}`}
                  className="rounded-lg border border-[#DCE4D9] bg-white px-4 py-2 text-sm font-medium hover:bg-[#EEF0E4]"
                >
                  Next
                </Link>
              ) : null}
            </nav>
          ) : null}
        </div>
      </main>
    </div>
  );
}
