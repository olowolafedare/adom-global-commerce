"use client";

import { useState, FormEvent } from "react";
import { requireUser } from "@/lib/auth";
import { SiteHeader } from "@/components/SiteHeader";
import { listCategories } from "@/lib/catalog";
import { query } from "@/lib/db";

export default function AddressesPageClient() {
  // This is a client component for form interactions
  return null;
}

// Server component wrapper
export default async function AddressesPage() {
  const user = await requireUser("/account/addresses");
  const [isSeller, categories] = await Promise.all([
    query(`select 1 as one from seller_members where user_id = $1 and is_active = true limit 1`, [user.id]).then(r => r.length > 0).catch(() => false),
    listCategories().catch(() => []),
  ]);

  return (
    <>
      <SiteHeader user={{ name: user.name, email: user.email, role: user.role }} isSeller={isSeller} categories={categories} />
      <main className="flex-1">
        <AddressesContent userId={user.id} />
      </main>
    </>
  );
}

async function AddressesContent({ userId }: { userId: string }) {
  const { getCustomerAddresses, upsertCustomerAddress, deleteCustomerAddress } = await import("@/lib/account");
  const addresses = await getCustomerAddresses(userId);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-900">My Addresses</h1>
        <AddAddressForm userId={userId} />
      </div>

      {addresses.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {addresses.map((address) => (
            <AddressCard key={address.id} address={address} userId={userId} />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-12 text-center">
          <p className="text-slate-500">No saved addresses.</p>
          <p className="mt-2 text-sm text-slate-400">Add an address to speed up checkout.</p>
        </div>
      )}
    </div>
  );
}

function AddAddressForm({ userId }: { userId: string }) {
  return (
    <form
      action="/api/addresses"
      method="POST"
      className="rounded-xl border border-emerald-300 bg-emerald-50 p-4"
    >
      <input type="hidden" name="isDefault" value="true" />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="recipient" className="block text-sm font-medium text-emerald-900">
            Recipient name
          </label>
          <input
            id="recipient"
            name="recipient"
            type="text"
            className="mt-1 w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-emerald-900">
            Phone
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            className="mt-1 w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="address" className="block text-sm font-medium text-emerald-900">
            Street address
          </label>
          <input
            id="address"
            name="address"
            type="text"
            required
            className="mt-1 w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="city" className="block text-sm font-medium text-emerald-900">
            City
          </label>
          <input
            id="city"
            name="city"
            type="text"
            required
            className="mt-1 w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="region" className="block text-sm font-medium text-emerald-900">
            State/Region
          </label>
          <input
            id="region"
            name="region"
            type="text"
            className="mt-1 w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm"
          />
        </div>
      </div>
      <button
        type="submit"
        className="mt-4 inline-flex items-center justify-center rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
      >
        Add address
      </button>
    </form>
  );
}

function AddressCard({ address, userId }: { address: any; userId: string }) {
  return (
    <form
      action="/api/addresses/delete"
      method="POST"
      className="relative rounded-xl border border-slate-200 bg-white p-4"
    >
      <input type="hidden" name="addressId" value={address.id} />
      <button
        type="submit"
        className="absolute top-2 right-2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-red-600"
        aria-label="Delete address"
      >
        <svg className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
      {address.is_default && (
        <span className="mb-2 inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
          Default
        </span>
      )}
      <address className="not-italic text-sm text-slate-700">
        {address.recipient ? <p className="font-medium">{address.recipient}</p> : null}
        <p>{address.address}</p>
        <p>{address.city}{address.region ? `, ${address.region}` : ""}</p>
        {address.phone && <p>{address.phone}</p>}
      </address>
    </form>
  );
}