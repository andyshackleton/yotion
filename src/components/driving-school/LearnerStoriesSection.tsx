import type {WebsiteConfig} from "../../lib/yotion-website-config";
export function LearnerStoriesSection({reviews,instructorName,showcase}:{reviews:WebsiteConfig["reviews"];instructorName?:string;showcase?:{reviewNotice:string;reviewAttributionNote:string}}){
 if(!reviews.items.length)return null;
 return <section className="section learner-stories" id="stories" aria-labelledby="stories-heading"><div className="wrap">
 <div className="stories-heading"><div><div className="eyebrow">THE PEOPLE BEHIND THE PROGRESS</div><h2 id="stories-heading">{reviews.heading.split(/\r?\n/).map((line,i)=><span key={i}>{i>0&&<br/>}{line}</span>)}</h2></div><p>Learning to drive is personal. This is where previous learners can explain what the experience was like, in their own words.</p></div>
 {!showcase&&reviews.items.some(r=>r.illustrative)&&<div className="stories-notice"><span className="example-label">EXAMPLE CONTENT</span><span>Illustrative reviews — fictional examples, not genuine learner feedback.</span></div>}
 {showcase&&<div className="stories-notice"><span className="example-label">EXAMPLE CONTENT</span><span>{showcase.reviewNotice}</span></div>}
 <div className="stories-grid">{reviews.items.map(r=><article className="story-card" key={r.id}>{r.theme&&<span className="story-theme">{r.theme}</span>}<blockquote>“{r.quote}”</blockquote><div className="story-person"><span className="story-initial" aria-hidden="true">{r.attribution.trim().split(/\s+/).slice(0,2).map(w=>w.charAt(0).toUpperCase()).join("")}</span><div><strong>{r.attribution}</strong>{r.passDate&&<span className="pass-date">Passed · {r.passDate}</span>}{r.illustrative?<small>Fictional review</small>:showcase&&<small>{showcase.reviewAttributionNote}</small>}</div></div></article>)}</div>
 <div className="stories-bottom"><p><strong>Could you see yourself taking that first step?</strong><br/>Tell {instructorName?.trim()||"your instructor"} what would help you feel comfortable.</p><a href="#enquire" className="btn">Ask about lessons <span className="cta-arrow" aria-hidden="true">→</span></a></div>
 </div></section>;
}
