import type {WebsiteConfig} from "../../lib/yotion-website-config";
import {isWeeklyWorkingHours} from "../../lib/yotion-customer-facts";

export function WorkingHoursSection({areas,showcaseNote}:{areas:WebsiteConfig["teachingAreas"];showcaseNote?:string}){
 const hours=areas.workingHours;
 const valid=isWeeklyWorkingHours(hours);
 const groups:{days:string[];start:string|null;end:string|null;active:boolean}[]=[];
 if(valid)for(const day of hours){
  const last=groups.at(-1);
  const name=day.day.charAt(0).toUpperCase()+day.day.slice(1);
  if(last&&last.active===day.isWorkingDay&&last.start===day.startTime&&last.end===day.endTime)last.days.push(name);
  else groups.push({days:[name],start:day.startTime,end:day.endTime,active:day.isWorkingDay});
 }

 const teachingGroups=groups.filter(group=>group.active);
 const legacySchedule=valid?undefined:areas.schedule?.trim();
 const note=showcaseNote??(areas.workingHoursIllustrative
  ?"This example shows how I’d display my teaching hours on a live site."
  :"Send me an enquiry and I’ll let you know which lesson times I have free."+
   (areas.waitingListWelcome?" If I’m fully booked, you’re welcome to ask about my waiting list.":""));

 return <article className="outcome" id="teaching-schedule">
  <h3>When I teach</h3>
  {teachingGroups.length>0
   ?<div className="sample-info">{teachingGroups.map(({days,start,end})=><p key={days[0]}>
     {days.length===1?days[0]:days[0]+"–"+days[days.length-1]}: {start}–{end}
    </p>)}</div>
   :<p className="sample-info">{legacySchedule||(valid?"I’m not currently listing any teaching days.":"Get in touch and we can talk about times that work for you.")}</p>}
  {(teachingGroups.length>0||legacySchedule||showcaseNote)&&<p className="fine">{note}</p>}
 </article>;
}
