"use client";
import { useRef } from "react";
import { workingDays, timeMinutes, isWeeklyWorkingHours, type WeeklyWorkingHours } from "../lib/yotion-customer-facts";
import "./weekly-working-hours-picker.css";

type Props = { value: WeeklyWorkingHours; onChange: (value: WeeklyWorkingHours) => void; disabled?: boolean; readOnly?: boolean };
const duration = (n: number) => Math.floor(n/60)+"h"+(n%60?" "+n%60+"m":"");
const label = (s: string) => s.charAt(0).toUpperCase()+s.slice(1);
const clock = (n: number) => String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
export function WeeklyWorkingHoursPicker({value,onChange,disabled=false,readOnly=false}: Props) {
  const locked=disabled||readOnly;
  const remembered=useRef<Record<string,{startTime:string;endTime:string}>>({});
  const valid=isWeeklyWorkingHours(value);
  const change=(i:number,patch:Partial<WeeklyWorkingHours[number]>)=>onChange(value.map((d,j)=>j===i?{...d,...patch}:d));
  const toggle=(i:number)=>{
    const d=value[i];
    if(d.isWorkingDay){
      if(d.startTime&&d.endTime) remembered.current[d.day]={startTime:d.startTime,endTime:d.endTime};
      change(i,{isWorkingDay:false,startTime:null,endTime:null});
    }else change(i,{isWorkingDay:true,...(remembered.current[d.day]??{startTime:"08:00",endTime:"18:00"})});
  };
  const canStep=(i:number,key:"startTime"|"endTime",delta:number)=>{
    const d=value[i],n=timeMinutes(d[key]),other=timeMinutes(d[key==="startTime"?"endTime":"startTime"]);
    if(n===null||other===null)return false;
    const next=n+delta;
    return next>=0&&next<=1439&&(key==="startTime"?next<other:next>other);
  };
  const groups: {days:string[];off:boolean;start:string|null;end:string|null}[]=[];
  let total=0;
  if(valid) for(const d of value){
    const last=groups[groups.length-1];
    if(last&&last.off===!d.isWorkingDay&&last.start===d.startTime&&last.end===d.endTime)last.days.push(label(d.day));
    else groups.push({days:[label(d.day)],off:!d.isWorkingDay,start:d.startTime,end:d.endTime});
    if(d.isWorkingDay)total+=timeMinutes(d.endTime)!-timeMinutes(d.startTime)!;
  }
  const monday=value[0];
  const copyAllowed=monday?.isWorkingDay&&timeMinutes(monday.startTime)!==null&&timeMinutes(monday.endTime)!==null&&timeMinutes(monday.endTime)!>timeMinutes(monday.startTime)!;
  return <fieldset className="wwh" disabled={locked}>
    <legend><span aria-hidden="true">▦ </span>Your working hours</legend>
    <p>Set your usual lesson times. Select Off on a day to switch it between teaching and a day off.</p>
    <div className="wwh-columns" aria-hidden="true"><span>Day</span><span>Start time</span><span>End time</span><span>Hours</span><span>Day off</span></div>
    {workingDays.map((day,i)=>{
      const d=value[i]; if(!d)return null;
      const start=timeMinutes(d.startTime),end=timeMinutes(d.endTime);
      const dayValid=start!==null&&end!==null&&end>start;
      return <div key={day}>
        <div className={"wwh-row"+(d.isWorkingDay?"":" wwh-off")}>
          <strong>{label(day)}</strong>
          {(["startTime","endTime"] as const).map(key=><div key={key} className="wwh-time">
            {d.isWorkingDay?<><button type="button" aria-label={label(day)+" decrease "+key} disabled={!canStep(i,key,-30)} onClick={()=>change(i,{[key]:clock(timeMinutes(d[key])!-30)})}>−</button>
            <input type="text" inputMode="numeric" maxLength={5} placeholder="HH:mm" aria-label={label(day)+(key==="startTime"?" start time":" end time")} aria-invalid={!dayValid} value={d[key]??""} onChange={e=>change(i,{[key]:e.target.value})}/>
            <button type="button" aria-label={label(day)+" increase "+key} disabled={!canStep(i,key,30)} onClick={()=>change(i,{[key]:clock(timeMinutes(d[key])!+30)})}>+</button></>:<span>—</span>}
          </div>)}
          <span className="wwh-duration">{!d.isWorkingDay?"—":dayValid?duration(end!-start!):"Invalid"}</span>
          <button type="button" className="wwh-toggle" aria-label={label(day)+" day off"} aria-pressed={!d.isWorkingDay} onClick={()=>toggle(i)}>{d.isWorkingDay?"☾":"✓"} Off</button>
        </div>
        {i===0&&<div className="wwh-copy"><button type="button" disabled={!copyAllowed} onClick={()=>onChange(value.map((v,j)=>j>=1&&j<=4?{...v,isWorkingDay:true,startTime:monday.startTime,endTime:monday.endTime}:v))}>Copy Monday to weekdays</button><small>Same hours Tuesday to Friday?</small></div>}
      </div>;
    })}
    <section className="wwh-summary" aria-live="polite"><h3>Your weekly schedule</h3><p>Check that this reflects your usual working week.</p>
      {!valid?<p role="alert">Enter valid working hours. End times must be later than start times.</p>:<>
        {groups.map(g=><div className="wwh-group" key={g.days[0]}><span><strong>{g.days.length===1?g.days[0]:g.days[0]+" – "+g.days[g.days.length-1]}</strong><small>{g.days.length} {g.off?"day(s) off":"working day(s)"}</small></span><span>{g.off?"Not working":g.start+" – "+g.end}</span></div>)}
        <div className="wwh-total">{value.filter(d=>d.isWorkingDay).length} working days · {value.filter(d=>!d.isWorkingDay).length} days off <strong>{duration(total)} per week</strong></div>
      </>}
    </section>
  </fieldset>;
}
