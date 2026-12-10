import type {WebsiteConfig} from "./yotion-website-config";
export type KnowledgeEntry={question:string;answer:string;href:string;source:string};
const questionKey=(s:string)=>s.toLowerCase().replace(/[’\x27]/g,"").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
export function websiteKnowledge(c:WebsiteConfig):KnowledgeEntry[]{
 const entries:KnowledgeEntry[]=[
  ...c.faq.items.filter(x=>x.question.trim()&&x.answer.trim()).map(x=>({question:x.question,answer:x.answer,href:"#questions",source:"Website FAQ"})),
  ...(c.assistant.knowledge||[]).filter(x=>x.approved&&x.question.trim()&&x.answer.trim()).map(x=>({question:x.question,answer:x.answer,href:"",source:"Approved knowledge: "+x.topic})),
  {question:"What lessons do you offer?",answer:c.lessons.items.map(x=>x.title+(x.price?" — "+x.price:"")+(x.description?". "+x.description:"")).join(" ")||c.lessons.intro,href:"#lessons",source:"Website lessons"},
  {question:"Where do you teach?",answer:c.teachingAreas.areas.join(", ")||"Please contact the instructor to confirm teaching areas.",href:"#lessons",source:"Website teaching areas"},
  ...(c.teachingAreas.workingHours?.length&&!c.teachingAreas.workingHoursIllustrative?[{question:"What are your teaching hours?",answer:c.teachingAreas.workingHours.filter(day=>day.isWorkingDay).map(day=>day.day+" "+day.startTime+"–"+day.endTime).join(", "),href:"#lessons",source:"Website teaching hours"}]:[]),
  {question:"How do I enquire?",answer:"Use the contact form on this page. Share your area, experience and preferred lesson times.",href:"#enquire",source:"Website contact"}
 ];
 const seen=new Set<string>();
 return entries.filter(e=>{const key=questionKey(e.question);if(!key||!e.answer.trim()||seen.has(key))return false;seen.add(key);return true;});
}
/** Pure and browser-safe: serialized into the customer and admin pages. */
export function matchKnowledge(query:string,entries:KnowledgeEntry[]):{entry:KnowledgeEntry|null;reason:string}{
 const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
 const q=normalize(query);
 if(!q)return {entry:null,reason:"empty"};
 const exact=entries.find(e=>normalize(e.question)===q);
 if(exact)return {entry:exact,reason:"exact"};
 // Common learner phrasing, matched only to a published answer.
 const intents:[RegExp,RegExp][]=[
  [/^(?:(?:how much (?:is|are|does|do)|what(?: s| are| is)? (?:the|your)) (?:a |an |your |manual |automatic |hourly |one hour |driving )*(?:lesson|lessons|hour|rate|prices?|rates?)(?: cost)?|(?:lesson |hourly )?(?:prices?|rates?|costs?))$/,/how much do driving lessons cost|what lessons do you offer/],
  [/^(?:i (?:am|m) (?:a |really |very )?(?:nervous|anxious)(?: learner| beginner| about driving)?|(?:can you |do you )?(?:teach|help) (?:anxious|nervous) (?:drivers|learners|beginners))$/,/nervous/],
  [/^(?:i (?:am|m) a (?:complete )?beginner|(?:do you (?:teach|take)|can you teach) (?:complete )?beginners|i (?:have |ve )?never driven(?: before)?)$/,/never driven|beginner/],
  [/^(?:where (?:are you based|do you cover)|what areas do you (?:cover|teach in)|which areas do you teach in)$/,/which areas do you cover|where do you teach/],
  [/^(?:how (?:can|do) i (?:book|enquire)(?: (?:my |a |the )?(?:first )?(?:lesson|lessons))?)$/,/how do i book my first lesson|how do i enquire/]
 ];
 const areaQuery=q.match(/^(?:do you (?:cover|teach in|offer lessons in)|can i have lessons in) (.+)$/);
 const coverage=entries.find(e=>e.source==="Website teaching areas");
 if(areaQuery&&coverage&&coverage.answer.split(",").some(area=>normalize(area)===areaQuery[1]))return {entry:coverage,reason:"listed teaching area"};
 const hours=entries.find(e=>e.source==="Website teaching hours");
 if(hours && /^(?:when do you (?:work|teach)|what (?:days|times|hours) do you (?:work|teach)|what are your (?:opening|working|teaching) hours)$/.test(q))return {entry:hours,reason:"teaching hours"};
 const plain=q.replace(/^(?:hi|hello) /,"").replace(/ please$/,"");
 for(const [pattern,target] of intents){
  if(pattern.test(plain)){
   const entry=entries.find(e=>target.test(normalize(e.question)));
   if(entry)return {entry,reason:"learner phrasing"};
  }
 }
 const stop=new Set(["what","where","when","which","who","how","does","do","can","could","would","will","you","your","the","are","for","and","about","with","have","there","please","tell","me","is","it","a","an"]);
 const tokens=(s:string)=>normalize(s).split(" ").filter(w=>w.length>2&&!stop.has(w));
 const words=new Set(tokens(q));
 if(!words.size)return {entry:null,reason:"no meaningful terms"};
 const scored=entries.map(e=>{const terms=new Set(tokens(e.question));const overlap=[...words].filter(w=>terms.has(w)).length;return {entry:e,overlap,score:overlap/Math.max(words.size,terms.size,1)};}).sort((a,b)=>b.score-a.score);
 const best=scored[0],second=scored[1];
 if(!best||best.overlap<2||best.score<0.6||(second&&second.score===best.score))return {entry:null,reason:"no confident match"};
 return {entry:best.entry,reason:"keyword match"};
}
