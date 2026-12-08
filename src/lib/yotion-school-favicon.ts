import type {WebsiteConfig} from "./yotion-website-config";
import {customSchoolPalette} from "./yotion-custom-palette";
export const schoolBrandColours:Record<string,string>={green:"#087f78",blue:"#0d397a",purple:"#4c1176",charcoal:"#3c424b",emerald:"#187043",red:"#b82e38",orange:"#b8480e",amber:"#926000",pink:"#ad286c",burgundy:"#842b4a",navy:"#193b66"};
export function schoolFavicon(branding:WebsiteConfig["branding"]){
 if(branding.logoUrl&&/^\/api\/website-media\/[0-9a-f-]{36}(?:\?.*)?$/i.test(branding.logoUrl))return branding.logoUrl;
 const colour=customSchoolPalette(branding.customColourHex)["--palette-087f78"]||schoolBrandColours[branding.colour]||schoolBrandColours.green;
 const initial=Array.from(branding.schoolName.trim())[0]?.toUpperCase()||"D";
 const letter=initial.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]||c));
 return "data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="'+colour+'"/><text x="32" y="46" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="42" fill="white">'+letter+'</text></svg>');
}
