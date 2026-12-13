import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser("/account/settings");
    const form = await req.formData();
    const type = form.get("type");
    if (type !== "export" && type !== "delete") {
      return NextResponse.json({ error: "Invalid type" }, { status: 400 });
    }
    const { serverEnv } = await import("@/lib/env");
    const dbHandle = db(serverEnv());
    try {
      await dbHandle.query(
        `insert into privacy_requests (customer_id, type, status)
         values ((select id from customers where auth_subject = (select auth_subject from users where id = $1)), $2, 'pending')`,
        [user.id, type],
      );
    } finally {
      await dbHandle.close();
    }
    return NextResponse.redirect(new URL("/account/settings?requested=" + type, req.url));
  } catch (error) {
    return NextResponse.json({ error: "Failed to submit request" }, { status: 500 });
  }
}