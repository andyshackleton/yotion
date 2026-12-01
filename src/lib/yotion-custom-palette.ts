const tokens=["152b36","087f78","e6f5ef","dfe6e4","62737a","f8faf8","41555b","f1f8f4","355b53","05675f","d7e8e0","183e3420","61d9a3","286c58","74d3ad","17332b0b","e8efeb","cad7d1","85cbb9","10242c","aabfc1","167b70","f3f8f6","d8e9e2","56b8aa","c8dfd6","b6d9cb","e8f5f0","eaf6f1","102e2b","d2e0dc","b8c9c3","a5f3d0","36544e","d4e7df","bcd0c9","d9e4df","158477","edf8f5","f3f6f5","344b50","e8eeeb","d5e9e0","e3eae7","fafbfa","f0f5f2","e0ebe5","345b53","173e3008","e4f4eb","f8faf9","e4ece8","152b361c","79bcb0","e3ebe7","667a7c","e3f3ee","dceae4","edf4ef","4c6960","c8ddd3","d6e5de","163c3220","f4f7f5","c3d3ca","627a6e","e5f1e8","577268","d9e7de","102b3508","48665a","3f5f53","edf5ef","dce9df","d6e5dc","ccdfd1","4a6958","49645b","3b5e50","152f33","c2d5cf","8bd8bc","345053","88d8b7","466764","d4e7de","eaf1ed","526b5f","446153","315f4e","c9e2d4","102b35aa","39705b","c5dbcf","688078","3f6858","102b3530","c9ddd2","122f3435","142f3518","eff7f2","658073","4a6e5f","f0f5f1","5e7f6a","c5dace","eef5ef","cedfd2","587360","f7faf6","e4eee1","4d6a50","d8e4d9","29473b","e4ece6","ecf4ec","63806c","6c7d71","163c3214","698072","dfeadf","102b3525"];
type RGB=[number,number,number];
const rgb=(hex:string):RGB=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)) as RGB;
const lum=(c:RGB)=>c.map(v=>{const n=v/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
const mix=(a:RGB,b:RGB,t:number):RGB=>a.map((v,i)=>Math.round(v+(b[i]-v)*t)) as RGB;
const hex=(c:RGB)=>"#"+c.map(v=>v.toString(16).padStart(2,"0")).join("");
export function customSchoolPalette(value?:string):Record<string,string>{
 if(!value||!/^#[0-9a-f]{6}$/i.test(value))return {};
 const brand=rgb(value.slice(1)),black:RGB=[0,0,0],white:RGB=[255,255,255];
 let accent=brand;
 while(lum(accent)>.175)accent=mix(accent,black,.08);
 const base=lum(rgb("087f78"));
 return Object.fromEntries(tokens.map(token=>{
  const l=lum(rgb(token)), t=l>=base?(l-base)/(1-base):(base-l)/base;
  const colour=mix(accent,l>=base?white:black,t);
  return ["--palette-"+token,hex(colour)+token.slice(6)];
 }));
}
