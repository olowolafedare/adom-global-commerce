"use client";

import { useRouter, useSearchParams } from "next/navigation";

interface ProductsFilterProps {
  status: string;
  q: string;
}

export function ProductsFilter({ status, q }: ProductsFilterProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleFilter = (newStatus: string, newQ: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (newStatus && newStatus !== "all") {
      params.set("status", newStatus);
    } else {
      params.delete("status");
    }
    if (newQ) {
      params.set("q", newQ);
    } else {
      params.delete("q");
    }
    params.delete("page");
    router.push(`/admin/products?${params.toString()}`);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newStatus = formData.get("status") as string;
    const newQ = formData.get("q") as string;
    handleFilter(newStatus, newQ);
  };

  const statusOptions = [
    { value: "all", label: "All statuses" },
    { value: "active", label: "Active" },
    { value: "approved", label: "Approved" },
    { value: "draft", label: "Draft" },
    { value: "pending_review", label: "Pending review" },
    { value: "rejected", label: "Rejected" },
    { value: "suspended", label: "Suspended" },
    { value: "archived", label: "Archived" },
  ];

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      <input
        type="search"
        name="q"
        defaultValue={q}
        placeholder="Search products, sellers, categories..."
        className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 w-64"
      />
      <select
        name="status"
        defaultValue={status ?? "all"}
        onChange={(e) => handleFilter(e.target.value, q)}
        className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
      >
        {statusOptions.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <button type="submit" className="sr-only">Filter</button>
    </form>
  );
}