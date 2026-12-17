import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getCustomerIdForUser, upsertCustomerAddress } from "@/lib/account";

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

    const hasAddress = Boolean(
      updates.recipient || updates.addressPhone || updates.address || updates.city || updates.region,
    );
    if (hasAddress && (!updates.address || !updates.city)) {
      return NextResponse.json({ error: "Street address and city are required." }, { status: 400 });
    }

    const customerId = await getCustomerIdForUser(user.id);
    if (!customerId) {
      return NextResponse.json({ error: "No customer record is linked to this account." }, { status: 404 });
    }

    const dbHandle = db();

    try {
      // Update customers table
      const customerUpdates = [];
      const customerValues = [];
      let idx = 1;
      if (updates.name !== undefined) { customerUpdates.push(`name = $${idx++}`); customerValues.push(updates.name || null); }
      if (updates.phone !== undefined) { customerUpdates.push(`phone = $${idx++}`); customerValues.push(updates.phone || null); }
      if (customerUpdates.length) {
        customerUpdates.push(`updated_at = now()`);
        customerValues.push(customerId);
        await dbHandle.query(
          `update customers set ${customerUpdates.join(", ")} where id = $${idx}`,
          customerValues,
        );
      }

      // Upsert default address
      if (hasAddress) {
        await upsertCustomerAddress(user.id, {
          recipient: updates.recipient || null,
          phone: (updates.addressPhone ?? updates.phone) || null,
          address: updates.address,
          city: updates.city,
          region: updates.region || null,
          countryCode: updates.countryCode || "NG",
        });
      }

      return NextResponse.redirect(new URL("/account?saved=1", req.url));
    } finally {
      await dbHandle.close();
    }
  } catch (error) {
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}