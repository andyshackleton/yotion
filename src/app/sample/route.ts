import {NextRequest,NextResponse} from "next/server";
export function GET(request:NextRequest){const url=request.nextUrl.clone();url.pathname="/sample-v2";return NextResponse.redirect(url,307);}
