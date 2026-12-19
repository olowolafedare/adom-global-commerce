import { NextRequest, NextResponse } from "next/server";

import { addToWishlist } from "@/lib/account";
import { currentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  let productId: unknown;
  try {
    const body = await req.json();
    productId = body?.productId;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!productId || typeof productId !== "string") {
    return NextResponse.json({ error: "Missing productId" }, { status: 400 });
  }
  try {
    const added = await addToWishlist(user.id, productId);
    if (!added) {
      return NextResponse.json({ error: "No customer record is linked to this account." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to add to wishlist" }, { status: 500 });
  }
}
