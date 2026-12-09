import type {ReactNode} from "react";

type Props = {
 id: string;
 label: string;
 required?: boolean;
 hint?: ReactNode;
 error?: string;
 hidden?: boolean;
 children: (attributes: {
  id:string;
  "aria-required"?:true;
  "aria-invalid"?:true;
  "aria-describedby"?:string;
 })=>ReactNode;
};

export function SetupField({id,label,required=false,hint,error,hidden,children}:Props){
 const describedBy=[hint?id+"-hint":null,error?id+"-error":null].filter(Boolean).join(" ");
 return <div className="setup-field" hidden={hidden}>
  <label htmlFor={id}>{label}<span className="setup-field-status">{required?" (required)":" (optional)"}</span></label>
  {hint&&<div id={id+"-hint"} className="setup-field-hint">{hint}</div>}
  {error&&<p id={id+"-error"} className="setup-field-error">{error}</p>}
  {children({id,"aria-required":required?true:undefined,"aria-invalid":error?true:undefined,"aria-describedby":describedBy||undefined})}
 </div>;
}
