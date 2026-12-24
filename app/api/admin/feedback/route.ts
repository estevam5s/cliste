import { NextResponse } from "next/server";
import { admin, getUserFromReq } from "@/lib/billing-server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const ADMINS = (process.env.ADMIN_EMAILS || "contato@estevamsouza.com.br,admin@estevamsouza.com.br").split(",").map((s)=>s.trim().toLowerCase()).filter(Boolean);
export async function GET(req: Request) {
  const user = await getUserFromReq(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!ADMINS.includes((user.email||"").toLowerCase())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const { data } = await admin.from("feedback").select("*").order("created_at",{ascending:false}).limit(300);
  return NextResponse.json({ items: data || [] });
}
