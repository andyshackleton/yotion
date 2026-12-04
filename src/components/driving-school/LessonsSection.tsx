import type {WebsiteConfig} from "../../lib/yotion-website-config";
import {TeachingAreasSection} from "./TeachingAreasSection";
import {WorkingHoursSection} from "./WorkingHoursSection";
export function LessonsSection({config,showcase}:{config:WebsiteConfig;showcase?:{lessonPriceNote:string;scheduleNote:string}}){
 const {lessons,teachingAreas}=config;
 return <section className="section" id="lessons"><div className="wrap"><div className="eyebrow">KNOW WHAT TO EXPECT</div><h2>{lessons.heading}</h2>{lessons.intro&&<p>{lessons.intro}</p>}<div className="outcome-grid">
 <article className="outcome">{lessons.items.length?lessons.items.map((item,i)=><div key={item.id} className={i?"lesson-option":undefined}><h3>{item.title}</h3>{item.price&&<div className="sample-price">{item.price.endsWith(" / hour")?<>{item.price.slice(0,-7)} <small>/ hour</small></>:item.price}</div>}<p className="sample-info">{item.description}</p>{item.priceNote?.trim()?<p className="sample-info">{item.priceNote.trim()}</p>:showcase&&i===0?<p>{showcase.lessonPriceNote}</p>:null}</div>):<><h3>Driving lessons</h3><p>Get in touch to discuss lesson options and prices.</p></>}</article>
 <TeachingAreasSection areas={teachingAreas}/><WorkingHoursSection areas={teachingAreas} showcaseNote={showcase?.scheduleNote}/>
 </div></div></section>;
}
