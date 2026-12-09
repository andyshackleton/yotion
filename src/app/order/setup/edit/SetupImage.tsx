"use client";
import {useState} from "react";

export function SetupImage({src,alt}:{src:string;alt:string}) {
 const [status,setStatus]=useState<"loading"|"ready"|"error">("loading");
 return <>
  {status==="loading"&&<small className="setup-media-status" role="status">Loading preview…</small>}
  {status==="error"&&<small role="status">Preview unavailable</small>}
  <img src={src} alt={alt} hidden={status!=="ready"} onLoad={()=>setStatus("ready")} onError={()=>setStatus("error")}/>
 </>;
}
