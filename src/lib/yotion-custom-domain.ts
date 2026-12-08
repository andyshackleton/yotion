import "server-only";
const project="prj_S1eqDkdQC1lIjkuJX4ZC5U7t5td4";
const scope="?slug=andy-shackletons-projects";
export function validCustomHostname(h:string){
 return h.length<=253&&/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?[.])+[a-z]{2,63}$/.test(h)&&!/(^|[.])(yotion[.]co[.]uk|vercel[.]app)$/.test(h);
}
async function api(path:string,method="GET",body?:object){
 const token=process.env.YOTION_VERCEL_TOKEN;
 if(!token)throw Error("Vercel credential missing");
 const r=await fetch("https://api.vercel.com"+path+scope,{method,headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined,cache:"no-store",signal:AbortSignal.timeout(10000)});
 return {status:r.status,data:await r.json()};
}
export async function connectCustomDomain(host:string){
 if(!validCustomHostname(host))throw Error("Invalid hostname");
 const path="/v9/projects/"+project+"/domains/"+encodeURIComponent(host);
 let r=await api(path);
 if(r.status===404){await api("/v10/projects/"+project+"/domains","POST",{name:host});r=await api(path);}
 if(r.status!==200||r.data.name!==host||r.data.redirect||r.data.gitBranch)throw Error("Hosting association failed");
 return r.data;
}
export async function customDomainConfiguration(host:string){
 if(!validCustomHostname(host))throw Error("Invalid hostname");
 const domain=await api("/v9/projects/"+project+"/domains/"+encodeURIComponent(host));
 const config=await api("/v6/domains/"+encodeURIComponent(host)+"/config");
 if(domain.status!==200||config.status!==200)throw Error("Hosting configuration unavailable");
 return {domain:domain.data,config:config.data};
}
export async function verifyCustomHosting(host:string){
 if(!validCustomHostname(host))return false;
 const path="/v9/projects/"+project+"/domains/"+encodeURIComponent(host);
 let r=await api(path);
 if(r.status!==200)return false;
 if(!r.data.verified){await api(path+"/verify","POST");r=await api(path);}
 const {config}=await customDomainConfiguration(host);
 if(!(r.status===200&&r.data.name===host&&r.data.verified===true&&!r.data.redirect&&!r.data.gitBranch&&config.misconfigured===false))return false;
 const response=await fetch("https://"+host+"/.well-known/yotion-host",{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(8000)});
 return response.status===204&&response.headers.get("x-yotion-host")===host;
}
