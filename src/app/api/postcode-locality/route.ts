import {NextRequest,NextResponse} from "next/server";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest){
 const postcode=(request.nextUrl.searchParams.get("postcode")||"").trim().toUpperCase();
 const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
 if(!/^(?:GIR\s?0AA|[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2})$/.test(postcode))return json({message:"Enter a full UK postcode."},400);
 try{
  const response=await fetch("https://api.postcodes.io/postcodes/"+encodeURIComponent(postcode),{signal:AbortSignal.timeout(4000),cache:"no-store"});
  if(response.status===404)return json({message:"Postcode not found. Enter your town or city manually."},404);
  if(!response.ok)throw Error("Lookup unavailable");
  const data=await response.json();
  const locality=typeof data.result?.admin_district==="string"?data.result.admin_district.trim():"";
  if(!locality)return json({message:"Enter your town or city manually."},404);
  return json({locality,source:"administrative district",requiresConfirmation:true});
 }catch{return json({message:"Lookup unavailable. Enter your town or city manually."},503);}
}
