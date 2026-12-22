import { NextRequest, NextResponse } from "next/server";
import { CUSTOMER_COOKIE } from "@/lib/customer";
import { DEMO_SESSION_MS, demoSessionCookie } from "@/lib/firebase/demo-session";
import { getStore } from "@/lib/stores";
import { DEMO_STORE_ID } from "@/lib/demo-pay";
import { allow } from "@/lib/rate-limit";

/** The showcase buyer (dashboard scripts/seed-demo.mjs). Only a login with the demo claim is handed out. */
const DEMO_EMAIL = process.env.DEMO_BUYER_EMAIL || "pembeli.demo@belidi.biz.id";

/** "Masuk sebagai pembeli demo" on the demo store: sets this domain's session cookie for the read-only demo buyer. */
export async function POST(req: NextRequest) {
  const { store: storeKey } = (await req.json().catch(() => ({}))) as { store?: string };
  const store = storeKey ? await getStore(storeKey) : null;
  if (store?.id !== DEMO_STORE_ID) return NextResponse.json({ error: "Hanya tersedia di toko demo." }, { status: 404 });
  if (!(await allow("session"))) return NextResponse.json({ error: "Terlalu banyak percobaan. Coba lagi nanti." }, { status: 429 });
  const session = await demoSessionCookie(DEMO_EMAIL);
  if (!session) return NextResponse.json({ error: "Akun pembeli demo belum disiapkan." }, { status: 404 });
  const res = NextResponse.json({ success: true });
  res.cookies.set(CUSTOMER_COOKIE, session, {
    maxAge: DEMO_SESSION_MS / 1000,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    sameSite: "lax",
  });
  return res;
}
