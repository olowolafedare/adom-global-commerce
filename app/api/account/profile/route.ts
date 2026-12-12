import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "../../../lib/auth";
import { query } from "../../../lib/db";
import { upsertCustomerAddress } from "../../../lib/account";

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser("/account/profile");
    const form = await req.formData();

    const updates: Record<string, string> = {};
    const fields = ["name", "phone", "recipient", "address", "city", "region", "countryCode", "addressPhone"];
    for (const field of fields) {
      const value = form.get(field);
      if (value !== null) updates[field] = String(value).trim();
    }

    const db = query({} as any); // Will be replaced with proper env
    // Use the server env
    const { serverEnv } = await import("@/lib/env");
    const dbHandle = query(serverEnv());

    try {
      // Update customers table
      const customerUpdates = [];
      const customerValues = [];
      let idx = 1;
      if (updates.name !== undefined) { customerUpdates.push(`name = $${idx++}`); customerValues.push(updates.name || null); }
      if (updates.phone !== undefined) { customerUpdates.push(`phone = $${idx++}`); customerValues.push(updates.phone || null); }
      if (updates.recipient !== undefined) { customerUpdates.push(`name = $${idx++}`); customerValues.push(updates.recipient || null); } // recipient stored as name fallback
      if (customerUpdates.length) {
        customerUpdates.push(`updated_at = now()`);
        customerValues.push(user.id);
        await dbHandle.query(
          `update customers set ${customerUpdates.join(", ")} where id = $${idx}`,
          customerValues,
        );
      }

      // Upsert default address
      if (updates.address || updates.city) {
        await upsertCustomerAddress(user.id, {
          label: "Delivery address",
          recipient: updates.recipient,
          phone: updates.addressPhone ?? updates.phone,
          address: updates.address ?? "",
          city: updates.city ?? "",
          region: updates.region ?? null,
          countryCode: updates.countryCode ?? "NG",
          isDefault: true,
        });
      }

      return NextResponse.redirect(new URL("/account?saved=1", req.url));
    } finally {
      await dbHandle.close();
    }
  } catch (error) {
    return NextResponse.json({ error: "Failed to update profile" }, 500);
  }
}