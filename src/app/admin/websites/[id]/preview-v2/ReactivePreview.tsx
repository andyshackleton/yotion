"use client";
import {SchoolEnquiryForm} from "../../../../../components/driving-school/SchoolEnquiryForm";
import {useEffect,useState} from "react";
import {isWebsiteConfig,type WebsiteConfig} from "../../../../../lib/yotion-website-config";
import {DrivingSchoolTemplate} from "../../../../../components/driving-school/DrivingSchoolTemplate";
export function ReactivePreview({initialConfig,requestId}:{initialConfig:WebsiteConfig;requestId:string}){
 const [config,setConfig]=useState(initialConfig);
 useEffect(()=>{
  if(window.parent===window)return;
  const origin=window.location.origin;
  const receive=(event:MessageEvent)=>{
   if(event.origin!==origin||event.source!==window.parent)return;
   const data=event.data;
   if(!data||data.requestId!==requestId)return;
   if(data.type==="yotion:preview-config"&&isWebsiteConfig(data.config)){
    const c:WebsiteConfig=data.config;
    setConfig({...c,contact:{...c.contact,email:""},assistant:{...c.assistant,knowledge:c.assistant.knowledge?.filter(k=>k.approved),unansweredQuestions:undefined}});
   }
   if(data.type==="yotion:preview-section"&&typeof data.section==="string"){
    const allowed=["home","lessons","teaching-schedule","instructor","stories","questions","enquire"];
    if(allowed.includes(data.section))document.getElementById(data.section)?.scrollIntoView({block:"start"});
   }
  };
  window.addEventListener("message",receive);
  window.parent.postMessage({type:"yotion:preview-ready",requestId},origin);
  return ()=>window.removeEventListener("message",receive);
 },[requestId]);
 return <DrivingSchoolTemplate config={config} form={<SchoolEnquiryForm/>}/>;
}
