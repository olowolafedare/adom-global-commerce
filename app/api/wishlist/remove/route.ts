import { NextRequest, NextResponse } from "next/server";
import { currentUser, requireUser } from "@/lib/auth";
import { removeFromWishlist } from "@/lib/account";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const contentType = req.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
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
      await removeFromWishlist(user.id, productId);
      return NextResponse.json({ ok: true });
    } catch {
      return NextResponse.json({ error: "Failed to remove from wishlist" }, { status: 500 });
    }
  }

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
