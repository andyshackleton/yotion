import { NextRequest, NextResponse } from "next/server";
import { POST as prospectsPost } from "../../prospects/route";
export const dynamic = "force-dynamic";
export const maxDuration = 90;
export function GET(request: NextRequest) {
 const url=new URL("/admin/prospects",request.url);
 url.search=request.nextUrl.search;
 return NextResponse.redirect(url,307);
}
export async function POST(request: NextRequest){return prospectsPost(request);}
