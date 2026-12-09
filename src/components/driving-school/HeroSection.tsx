import type {WebsiteConfig} from "../../lib/yotion-website-config";
type Props={textured?:boolean;illustrative?:boolean;config:WebsiteConfig;imageUrl?:string;imageAlt?:string;imageCaption?:string;reassurance?:string[]};
export function HeroSection({config,imageUrl,imageAlt,imageCaption,reassurance=[],illustrative=false,textured=false}:Props){
 const {hero,branding,instructor}=config;
 const image=hero.imageUrl||imageUrl;
 const titles=config.lessons.items.map(item=>item.title.toLowerCase()).join(" ");
 const mode=titles.includes("manual")&&titles.includes("automatic")?"Manual & automatic lessons":titles.includes("automatic")?"Automatic lessons":titles.includes("manual")?"Manual lessons":"Driving lessons";
 const benefits=reassurance.length?reassurance:["Learn at your own pace",mode,config.lessons.items.length&&config.lessons.items.every(item=>item.price?.trim())?"Clear prices before you book":"Discuss prices before booking"];
 const paragraphs=hero.description.split(/\r?\n[ \t]*\r?\n/).filter(Boolean);
 const photo=image&&<img src={image} width={1536} height={1024} alt={imageAlt??"Driving school instructor"} fetchPriority="high"/>;
 return <><section className={textured ? "sample-hero sample-hero--textured" : "sample-hero"}><div className="wrap hero-grid"><div>
 <div className="eyebrow">{hero.eyebrow}</div><h1>{hero.headline}{hero.headlineAccent&&<><br/><em>{hero.headlineAccent}</em></>}</h1>
 {paragraphs.map((p,i)=><p key={i} className={i===0?"lead":undefined}>{p}</p>)}
 <a className="btn" href={hero.primaryCtaTarget}>{hero.primaryCtaLabel.replace(/\s*→$/,"")} <span className="cta-arrow" aria-hidden="true">→</span></a>
 <p className="fine">Check availability before making plans. An enquiry doesn't reserve a lesson.</p>
 </div>{image&&<figure className="instructor-hero-photo"><div className="hero-handwritten"><span>Meet {branding.schoolName}<br/><small>{`and ${instructor.name||"your instructor"} behind the wheel!`}</small></span><svg viewBox={textured ? "0 0 100 96" : "0 0 100 70"} aria-hidden="true">
 <path d="M7 12C61-3 87 13 76 53M62 42L75 56L89 43"/>
 {textured&&<g className="hero-map-pin">
  <ellipse cx="75" cy="92" rx="10" ry="3"/>
  <path d="M75 91C72 87 63 80 63 73a12 12 0 0 1 24 0c0 7-9 14-12 18Z"/>
  <circle cx="75" cy="73" r="4.5"/>
 </g>}
 </svg></div>{textured ? <div className="hero-photo-frame">{photo}</div> : photo}{imageCaption&&<figcaption>{imageCaption}</figcaption>}</figure>}</div></section>
 <div className="wrap reassurance">{benefits.map(t=><span key={t}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>{t}</span>)}</div></>;
}
