/** UI-001 v1.0.0 — shared weekly availability picker. */
const days=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const periods=[
 ["Morning","Before 12pm",'<path d="M3 17h18M5 21h14M7 17a5 5 0 0 1 10 0M12 3v4m-2-2 2-2 2 2M4 10l2 2m14-2-2 2"/>'],
 ["Afternoon","12pm–5pm",'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>'],
 ["Evening","After 5pm",'<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>'],
 ["Flexible","Any time",'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>']
];
const markup='<fieldset class="weekly-availability" data-weekly-availability><legend>Preferred lesson times (optional)</legend><p>Choose the days and times that suit you.</p><div class="wa-days" role="group" aria-label="Days of the week">'+days.map((day,i)=>'<button type="button" data-wa-day="'+i+'" aria-label="'+day+'" aria-pressed="false">'+day.slice(0,3)+'</button>').join("")+'</div>'+days.map((day,i)=>'<div class="wa-row" data-wa-row="'+i+'" hidden><strong>'+day+'</strong><div class="wa-periods" role="group" aria-label="'+day+' times">'+periods.map(([name,description,path])=>'<button type="button" data-wa-period="'+name+'" aria-pressed="false"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg><span>'+name+'</span><small>'+description+'</small></button>').join("")+'</div></div>').join("")+'<div class="wa-summary"><div><strong>Your availability</strong><button type="button" data-wa-clear>Clear selection</button></div><p data-wa-summary aria-live="polite">No preferred lesson times selected.</p></div><input type="hidden" id="time" value=""><input class="wa-validation" aria-label="Availability selection" tabindex="-1" type="text" value="valid"></fieldset>';
const styles='<style>.weekly-availability{border:0;padding:0;margin:1rem 0;min-width:0;font:inherit}.weekly-availability legend{font-weight:700;padding:0}.weekly-availability p{margin:.35rem 0 .75rem;font-size:.875rem}.wa-days,.wa-periods{display:grid;gap:5px;grid-template-columns:repeat(7,minmax(0,1fr))}.wa-periods{grid-template-columns:repeat(4,minmax(0,1fr))}.weekly-availability button{font:inherit;color:var(--navy);background:white;border:1px solid var(--line);cursor:pointer;min-width:0;box-shadow:none;transform:none}.wa-days button{border-radius:999px;padding:9px 0;font-size:.8rem;min-height:44px}.wa-periods button{border-radius:12px;padding:10px 2px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:clamp(.65rem,1.5vw,.8rem);font-weight:600;min-height:76px}.wa-periods small{font-size:.68rem;font-weight:400;line-height:1.2}.weekly-availability button[aria-pressed=true]{color:var(--teal);border-color:var(--teal);background:var(--mint)}.weekly-availability button:hover{border-color:var(--teal)}.weekly-availability button:focus-visible{outline:2px solid var(--teal);outline-offset:2px}.wa-row{margin-top:12px}.wa-row[hidden]{display:none!important}.wa-row>strong{display:block;margin-bottom:6px;font-size:.875rem}.wa-summary{background:var(--mint);border-radius:12px;padding:12px;margin-top:14px}.wa-summary>div{display:flex;align-items:center;justify-content:space-between;gap:8px}.wa-summary button{border:0;background:transparent;color:var(--teal);font-size:.8rem;text-decoration:underline;padding:6px}.wa-summary p{white-space:pre-line;margin:5px 0 0}.weekly-availability .wa-validation{position:absolute;width:1px!important;height:1px!important;opacity:0;padding:0!important;pointer-events:none}</style>';
const script='<script>('+function(){
 const root=document.querySelector<HTMLElement>("[data-weekly-availability]");
 if(!root)return;
 const form=root.closest("form")!;
 const dayButtons=Array.from(root.querySelectorAll<HTMLButtonElement>("[data-wa-day]"));
 const rows=Array.from(root.querySelectorAll<HTMLElement>("[data-wa-row]"));
 const value=root.querySelector<HTMLInputElement>("#time")!;
 const validation=root.querySelector<HTMLInputElement>(".wa-validation")!;
 const summary=root.querySelector<HTMLElement>("[data-wa-summary]")!;
 const selected=new Map<number,Set<string>>();
 function render(){
  const lines:string[]=[];let incomplete=false;
  dayButtons.forEach((button,i)=>{
   const choices=selected.get(i);
   button.setAttribute("aria-pressed",String(!!choices));rows[i].hidden=!choices;
   const labels:string[]=[];
   rows[i].querySelectorAll<HTMLButtonElement>("[data-wa-period]").forEach(period=>{
    const name=period.dataset.waPeriod!;
    const active=!!choices?.has(name);
    period.setAttribute("aria-pressed",String(active));if(active)labels.push(name);
   });
   if(choices){if(!labels.length)incomplete=true;lines.push(button.getAttribute("aria-label")+": "+(labels.join(", ")||"Select a time"));}
  });
  value.value=incomplete?"":lines.join("; ");
  summary.textContent=lines.join("\n")||"No preferred lesson times selected.";
  validation.setCustomValidity(incomplete?"Choose at least one time for each selected day.":"");
 }
 root.addEventListener("click",event=>{
  const button=(event.target as Element).closest<HTMLButtonElement>("button");
  if(!button)return;
  if(button.hasAttribute("data-wa-clear"))selected.clear();
  else if(button.hasAttribute("data-wa-day")){
   const i=Number(button.dataset.waDay);if(selected.has(i))selected.delete(i);else selected.set(i,new Set());
  }else if(button.hasAttribute("data-wa-period")){
   const i=Number(button.closest<HTMLElement>("[data-wa-row]")!.dataset.waRow);
   const choices=selected.get(i);if(!choices)return;
   const name=button.dataset.waPeriod!;
   if(choices.has(name))choices.delete(name);
   else {if(name==="Flexible")choices.clear();else choices.delete("Flexible");choices.add(name);}
  }else return;
  render();
 });
 validation.addEventListener("invalid",()=>{const i=Array.from(selected).find(([,v])=>!v.size)?.[0];if(i!==undefined)rows[i].querySelector("button")?.focus();});
 form.addEventListener("reset",()=>{selected.clear();queueMicrotask(render);});
 render();
}.toString()+')();</script>';
export function applyWeeklyAvailability(html:string):string{
 const pattern=/<div><label for="time">Preferred time<\/label><select id="time">[\s\S]*?<\/select><\/div><\/div>/;
 if(!pattern.test(html))return html;
 return html.replace(pattern,()=>'</div>'+markup).replace("</head>",styles+"</head>").replace("</body>",script+"</body>");
}
