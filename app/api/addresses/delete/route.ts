import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { deleteCustomerAddress } from "@/lib/account";

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser("/account/addresses");
    const form = await req.formData();
    const addressId = form.get("addressId");
    if (!addressId || typeof addressId !== "string") {
      return NextResponse.json({ error: "Missing addressId" }, { status: 400 });
    }
    await deleteCustomerAddress(addressId, user.id);
    return NextResponse.redirect(new URL("/account/addresses", req.url));
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete address" }, { status: 500 });
  }
}