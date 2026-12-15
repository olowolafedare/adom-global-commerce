"use client";

import { useState } from "react";

export function CategoryForm() {
  const [isActive, setIsActive] = useState(true);

  return (
    <form action="/api/admin/categories" method="post" className="mb-8 rounded-xl border border-[#DCE4D9] bg-white p-6">
      <h2 className="text-lg font-semibold text-[#183B27]">Add category</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-4">
        <div>
          <label htmlFor="slug" className="block text-sm font-medium text-slate-700">Slug</label>
          <input type="text" id="slug" name="slug" required placeholder="e.g., electronics" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600" />
        </div>
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-slate-700">Name</label>
          <input type="text" id="name" name="name" required placeholder="e.g., Electronics" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600" />
        </div>
        <div>
          <label htmlFor="icon" className="block text-sm font-medium text-slate-700">Icon</label>
          <input type="text" id="icon" name="icon" placeholder="e.g., smartphone" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600" />
        </div>
        <div className="flex items-end">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" name="isActive" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
            <span className="text-sm font-medium text-slate-700">Active</span>
          </label>
        </div>
      </div>
      <div className="mt-4">
        <button type="submit" className="rounded-xl bg-emerald-700 px-6 py-3 text-base font-bold text-white hover:bg-emerald-800">Add category</button>
      </div>
    </form>
  );
}