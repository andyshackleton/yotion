import { NextRequest, NextResponse } from "next/server";
import { db, hashToken } from "../../../../../lib/yotion-db";
import { isSameOriginPost } from "../../../../../lib/yotion-admin-csrf";

export async function POST(request: NextRequest, context: { params: Promise<{ token: string }> }) {
  if (!isSameOriginPost(request)) return new NextResponse(null, { status: 403 });
  const { token } = await context.params;
  if (!/^[A-Za-z0-9_-]{32}$/.test(token)) return new NextResponse(null, { status: 404 });
  const { error } = await db().rpc("yotion_record_outreach_demo_visit", { p_hash: hashToken(token) });
  return new NextResponse(null, { status: error ? 503 : 204, headers: { "Cache-Control": "no-store" } });
}
