import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { removeFromWishlist } from "@/lib/account";

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser("/account/wishlist");
    const form = await req.formData();
    const productId = form.get("productId");
    if (!productId || typeof productId !== "string") {
      return NextResponse.json({ error: "Missing productId" }, { status: 400 });
    }
    await removeFromWishlist(user.id, productId);
    return NextResponse.redirect(new URL("/account/wishlist", req.url));
  } catch (error) {
    return NextResponse.json({ error: "Failed to remove from wishlist" }, { status: 500 });
  }
}