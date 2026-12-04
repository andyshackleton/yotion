import type {WebsiteConfig} from "../../lib/yotion-website-config";
type Props={illustrative?:boolean;config:WebsiteConfig;imageUrl?:string;imageAlt?:string;imageCaption?:string;reassurance?:string[]};
export function HeroSection({config,imageUrl,imageAlt,imageCaption,reassurance=[],illustrative=false}:Props){
 const {hero,branding,instructor}=config;
 const image=hero.imageUrl||imageUrl;
 const titles=config.lessons.items.map(item=>item.title.toLowerCase()).join(" ");
 const mode=titles.includes("manual")&&titles.includes("automatic")?"Manual & automatic lessons":titles.includes("automatic")?"Automatic lessons":titles.includes("manual")?"Manual lessons":"Driving lessons";
 const benefits=reassurance.length?reassurance:["Learn at your own pace",mode,config.lessons.items.length&&config.lessons.items.every(item=>item.price?.trim())?"Clear prices before you book":"Discuss prices before booking"];
 const paths=["M12 20s-8-4.5-8-10a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.5-8 10-8 10Z","M5 17H3v-5l2-5h14l2 5v5h-2M5 17v2m14-2v2M5 17h14M3 12h18M7 15h1m8 0h1","M16 5H9a3 3 0 0 0-3 3v11m-2 0h15M4 12h11"];
 const paragraphs=hero.description.split(/\r?\n[ \t]*\r?\n/).filter(Boolean);
 return <><section className="sample-hero"><div className="wrap hero-grid"><div>
 <div className="eyebrow">{hero.eyebrow}</div><h1>{hero.headline}{hero.headlineAccent&&<><br/><em>{hero.headlineAccent}</em></>}</h1>
 {paragraphs.map((p,i)=><p key={i} className={i===0?"lead":undefined}>{p}</p>)}
 <a className="btn" href={hero.primaryCtaTarget}>{hero.primaryCtaLabel.replace(/\s*→$/,"")} <span className="cta-arrow" aria-hidden="true">→</span></a>
 <p className="fine">Check availability before making plans. An enquiry doesn't reserve a lesson.</p>
 </div>{image&&<figure className="instructor-hero-photo"><div className="hero-handwritten"><span>Meet {branding.schoolName}<br/><small>{`and ${instructor.name||"your instructor"} behind the wheel!`}</small></span><svg viewBox="0 0 100 70" aria-hidden="true"><path d="M7 12C61-3 87 13 76 53M62 42L75 56L89 43"/></svg></div><img src={image} width={1536} height={1024} alt={imageAlt??"Driving school instructor"} fetchPriority="high"/>{imageCaption&&<figcaption>{imageCaption}</figcaption>}</figure>}</div></section>
 <div className="wrap reassurance">{benefits.map((t,i)=><span key={t}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[i%3]}/></svg>{t}</span>)}</div></>;
}
