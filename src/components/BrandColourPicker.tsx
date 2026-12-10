"use client";

import { useId } from "react";
import { brandPalette } from "../lib/yotion-brand-palette";
import type { BrandColour } from "../lib/yotion-customer-facts";

type Props = {
  value: BrandColour | null;
  onChange: (value: BrandColour | null) => void;
  disabled?: boolean;
  readOnly?: boolean;
  label?: string;
  sample?: boolean;
};

function contrastingText(hex:string):string {
  if(!/^#[0-9a-f]{6}$/i.test(hex))return "#172e2b";
  const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  const l=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
  return (l+.05)/.05>=1.05/(l+.05)?"#000000":"#ffffff";
}

export function BrandColourPicker({ value, onChange, disabled, readOnly, label = "Preferred brand colour", sample }: Props) {
  const id = useId();
  const preset = brandPalette.find(colour => colour.name === value?.name && colour.hex === value.hex);
  const selection = preset?.hex ?? (value?.hex ? "custom" : value?.name ? "help" : "");
  return <><link rel="stylesheet" href="/brand-colour-picker.css" precedence="yotion-form"/><fieldset className="brand-colour-field" disabled={disabled || readOnly}>
    <label htmlFor={id}>{label}</label>
    <div className="brand-colour-control">
      <select id={id} value={selection} onChange={event => {
        const choice = event.target.value;
        const colour = brandPalette.find(item => item.hex === choice);
        onChange(colour ?? (choice === "custom" ? { name: "Custom colour", hex: value?.hex ?? "#175e4c" }
          : choice === "help" ? { name: "Help me choose", hex: null } : null));
      }}>
        <option value="">{sample ? "Original colours" : "Choose a colour"}</option>
        {brandPalette.map(colour => <option value={colour.hex} key={colour.hex}>{colour.name}</option>)}
        <option value="custom">Custom colour</option>
        {!sample && <option value="help">Help me choose</option>}
      </select>
      <span className="brand-colour-swatch" style={{ backgroundColor: value?.hex ?? undefined }} aria-hidden="true" />
    </div>
    {selection === "custom" && value?.hex && <div className="brand-colour-custom">
      <label htmlFor={id + "-custom"}>Custom colour</label>
      <input id={id + "-custom"} type="color" value={value.hex}
        onChange={event => onChange({ name: "Custom colour", hex: event.target.value })} />
      <output>{value.hex.toUpperCase()}</output>
    </div>}
    {!sample && value?.hex && <div className="brand-colour-preview">
      <small>Example of your selected colour</small>
      <strong>Your journey starts here.</strong>
      <span style={{ backgroundColor: value.hex, color: contrastingText(value.hex) }}>Enquire about lessons</span>
    </div>}
    {value?.name === "Help me choose" && <p>We’ll help you choose a colour that suits your school.</p>}
  </fieldset></>;
}
