"use client";

import { useState } from "react";

export function CategoryActions({ category }: { category: { slug: string; is_active: boolean } }) {
  const [showConfirm, setShowConfirm] = useState(false);

  return (
    <div className="flex items-center justify-end gap-2">
      <form action="/api/admin/categories" method="post" className="inline">
        <input type="hidden" name="slug" value={category.slug} />
        <input type="hidden" name="action" value={category.is_active ? "deactivate" : "activate"} />
        <button type="submit" className="text-sm font-medium text-emerald-700 hover:underline">
          {category.is_active ? "Deactivate" : "Activate"}
        </button>
      </form>
      {showConfirm ? (
        <form action="/api/admin/categories" method="post" className="inline flex items-center gap-2">
          <input type="hidden" name="slug" value={category.slug} />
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