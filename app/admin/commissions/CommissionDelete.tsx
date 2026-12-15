"use client";

import { useState } from "react";

export function CommissionDelete({ comm }: { comm: { id: string; scope: string } }) {
  const [showConfirm, setShowConfirm] = useState(false);

  if (comm.scope === "default") return null;

  return (
    <div>
      {showConfirm ? (
        <form action="/api/admin/commissions" method="post" className="inline flex items-center gap-2">
          <input type="hidden" name="commissionId" value={comm.id} />
          <input type="hidden" name="action" value="delete" />
          <button type="button" onClick={() => setShowConfirm(false)} className="text-sm font-medium text-[#6A7D70] hover:underline">Cancel</button>
          <button type="submit" className="text-sm font-medium text-red-600 hover:underline">Confirm delete</button>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setShowConfirm(true)}
          className="text-sm font-medium text-red-600 hover:underline"
        >
          Delete
        </button>
      )}
    </div>
  );
}