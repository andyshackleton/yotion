"use client";
import { useId, useState, useRef } from "react";
import type { BrandColour } from "../lib/yotion-customer-facts";
import "./brand-colour-picker.css";

export const brandPalette = [
  {name:"Forest green",hex:"#175e4c"},{name:"Navy blue",hex:"#1e3a5f"},
  {name:"Royal blue",hex:"#315ac9"},{name:"Sky blue",hex:"#38a5d5"},
  {name:"Teal",hex:"#168b8b"},{name:"Purple",hex:"#7952a3"},
  {name:"Red",hex:"#c43838"},{name:"Orange",hex:"#e67e22"},
  {name:"Yellow",hex:"#e9bd36"},{name:"Pink",hex:"#d96b9b"},
  {name:"Charcoal",hex:"#343a40"},{name:"Black",hex:"#151515"}
] as const;
type Props = {value:BrandColour|null;onChange:(value:BrandColour|null)=>void;disabled?:boolean;readOnly?:boolean};
export function contrastingText(hex:string):string {
  if(!/^#[0-9a-f]{6}$/i.test(hex))return "#172e2b";
  const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  const l=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
  return (l+.05)/.05>=1.05/(l+.05)?"#000000":"#ffffff";
}
export function BrandColourPicker({value,onChange,disabled=false,readOnly=false}:Props){
  const id=useId(),trigger=useRef<HTMLButtonElement>(null);
  const [open,setOpen]=useState(false);
  const locked=disabled||readOnly;
  const custom=!!value?.hex&&!brandPalette.some(c=>c.name===value.name&&c.hex===value.hex);
  const choose=(v:BrandColour|null)=>{onChange(v);setOpen(false);trigger.current?.focus()};
  const swatch=(hex:string|null|undefined)=><span className="bcp-swatch" aria-hidden="true" style={hex?{backgroundColor:hex}:undefined}>{!hex?"—":null}</span>;
  return <fieldset className="bcp" disabled={locked}>
    <legend>Preferred brand colour</legend>
    <p>Choose a colour that represents your driving school.</p>
    <div className="bcp-dropdown" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false)}} onKeyDown={e=>{if(e.key==="Escape"){setOpen(false);trigger.current?.focus()}}}>
      <button ref={trigger} type="button" className="bcp-trigger" aria-expanded={open&&!locked} aria-controls={id+"-options"} onClick={()=>setOpen(v=>!v)}>{swatch(value?.hex)}<span>{value?.name??"Choose a colour"}</span><span aria-hidden="true" className="bcp-chevron">⌄</span></button>
      <div id={id+"-options"} className="bcp-options" hidden={!open||locked} role="group" aria-label="Brand colour options">
        {brandPalette.map(c=><button type="button" key={c.hex} aria-pressed={value?.hex===c.hex&&value.name===c.name} onClick={()=>choose({...c})}>{swatch(c.hex)}<span>{c.name}</span>{value?.hex===c.hex&&value.name===c.name&&<span aria-hidden="true">✓</span>}</button>)}
        <button type="button" aria-pressed={custom} onClick={()=>choose({name:"Custom colour",hex:value?.hex??"#175e4c"})}>{swatch(custom?value?.hex:null)}<span>Custom colour</span></button>
        <button type="button" aria-pressed={value?.name==="Help me choose"} onClick={()=>choose({name:"Help me choose",hex:null})}>{swatch(null)}<span>Help me choose</span></button>
        <button type="button" onClick={()=>choose(null)}>Clear selection</button>
      </div>
    </div>
    {custom&&value?.hex&&<div className="bcp-custom"><label htmlFor={id+"-custom"}>Choose your custom colour</label><input id={id+"-custom"} type="color" value={value.hex} onChange={e=>onChange({name:"Custom colour",hex:e.target.value})}/><output>{value.hex.toUpperCase()}</output></div>}
    {value?.hex&&<div className="bcp-preview"><small>Example of your selected colour</small><strong>Your journey starts here.</strong><span>Build your confidence behind the wheel.</span><span className="bcp-example" style={{backgroundColor:value.hex,color:contrastingText(value.hex)}}>Enquire about lessons</span></div>}
    {value?.name==="Help me choose"&&<p>We’ll help you choose a colour that suits your school.</p>}
  </fieldset>;
}
