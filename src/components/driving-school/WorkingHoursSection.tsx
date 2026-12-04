import {isScheduleIntroStale,type WebsiteConfig} from "../../lib/yotion-website-config";
import {isWeeklyWorkingHours} from "../../lib/yotion-customer-facts";
export function WorkingHoursSection({areas,showcaseNote}:{areas:WebsiteConfig["teachingAreas"];showcaseNote?:string}){
 const hours=areas.workingHours;
 const valid=hours!=null&&isWeeklyWorkingHours(hours);
 const stale=isScheduleIntroStale({teachingAreas:areas} as WebsiteConfig);
 const groups:{days:string[];start:string|null;end:string|null;active:boolean}[]=[];
 if(valid)for(const d of hours){
 const last=groups[groups.length-1],name=d.day.charAt(0).toUpperCase()+d.day.slice(1);
 if(last&&last.active===d.isWorkingDay&&last.start===d.startTime&&last.end===d.endTime)last.days.push(name);
 else groups.push({days:[name],start:d.startTime,end:d.endTime,active:d.isWorkingDay});
 }
 const intro=areas.scheduleIntro&&!stale?areas.scheduleIntro:!valid?areas.schedule:undefined;
 return <article className="outcome" id="teaching-schedule"><h3>When we teach</h3>{intro?<p className="sample-info">{intro}</p>:valid?<div className="sample-info">{groups.map(g=><p key={g.days[0]}>{g.days.length===1?g.days[0]:g.days[0]+" – "+g.days[g.days.length-1]}: {g.active?g.start+"–"+g.end:"Not teaching"}</p>)}</div>:<p className="sample-info">Get in touch to discuss suitable lesson times.</p>}<p className="fine">{(areas.workingHoursIllustrative?"Illustrative teaching hours for this demonstration. Actual working hours and lesson availability must be confirmed.":showcaseNote)??("These are typical teaching times, not confirmed available slots."+(areas.waitingListWelcome?" Waiting-list requests are welcome.":""))}</p></article>;
}
