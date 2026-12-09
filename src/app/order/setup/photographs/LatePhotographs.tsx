"use client";
import {useState} from "react";
import {OrderPhotographs} from "../edit/OrderPhotographs";

export function LatePhotographs({token,websitePermission,aiPermission}:{token:string;websitePermission:boolean;aiPermission:boolean}){
 const [permission,setPermission]=useState(websitePermission);
 const [ai,setAi]=useState(aiPermission);
 return <OrderPhotographs token={token} onBusy={()=>{}} permission={permission} ai={ai} onPermission={setPermission} onAi={setAi}/>;
}
