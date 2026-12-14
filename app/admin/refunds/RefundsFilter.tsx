"use client";

import { useRouter, useSearchParams } from "next/navigation";

interface RefundsFilterProps {
  status: string;
}

export function RefundsFilter({ status }: RefundsFilterProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleFilter = (newStatus: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (newStatus) {
      params.set("status", newStatus);
    } else {
      params.delete("status");
    }
    params.delete("page");
    router.push(`/admin/refunds?${params.toString()}`);
  };

  const statusOptions = [
    { value: "", label: "All statuses" },
    { value: "requested", label: "Requested" },
    { value: "approved", label: "Approved" },
    { value: "processed", label: "Processed" },
    { value: "rejected", label: "Rejected" },
  ];

  return (
    <form className="flex items-center gap-2">
      <select
        value={status}
        onChange={(e) => handleFilter(e.target.value)}
        className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
      >
        {statusOptions.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </form>
  );
}