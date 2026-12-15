import { NextResponse } from "next/server";

import { getCustomerWishlist } from "@/lib/account";
import { currentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const rows = await getCustomerWishlist(user.id);
    return NextResponse.json({ productIds: rows.map((r) => r.product_id) });
  } catch {
    return NextResponse.json({ error: "Failed to load wishlist" }, { status: 500 });
  }
}
