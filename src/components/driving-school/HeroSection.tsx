import type {WebsiteConfig} from "../../lib/yotion-website-config";
type Props={illustrative?:boolean;config:WebsiteConfig;imageUrl?:string;imageAlt?:string;imageCaption?:string;reassurance?:string[]};
export function HeroSection({config,imageUrl,imageAlt,imageCaption,reassurance=[],illustrative=false}:Props){
 const {hero,branding,instructor}=config;
 const image=hero.imageUrl||imageUrl;
 const paragraphs=hero.description.split(/\r?\n[ \t]*\r?\n/).filter(Boolean);
 return <><section className="sample-hero"><div className="wrap hero-grid"><div>
 <div className="eyebrow">{hero.eyebrow}</div><h1>{hero.headline}{hero.headlineAccent&&<><br/><em>{hero.headlineAccent}</em></>}</h1>
 {paragraphs.map((p,i)=><p key={i} className={i===0?"lead":undefined}>{p}</p>)}
 <a className="btn" href={hero.primaryCtaTarget}>{hero.primaryCtaLabel.replace(/\s*→$/,"")} <span className="cta-arrow" aria-hidden="true">→</span></a>
 <p className="fine">Check availability before making plans. An enquiry doesn't reserve a lesson.</p>
 </div>{image&&<figure className="instructor-hero-photo"><div className="hero-handwritten"><span>Meet {branding.schoolName}<br/><small>{illustrative?"Your road to independence starts here!":`and ${instructor.name||"your instructor"} behind the wheel!`}</small></span><svg viewBox="0 0 100 70" aria-hidden="true"><path d="M7 12C61-3 87 13 76 53M62 42L75 56L89 43"/></svg></div><img src={image} width={1536} height={1024} alt={imageAlt??"Driving school instructor"} fetchPriority="high"/>{imageCaption&&<figcaption>{imageCaption}</figcaption>}</figure>}</div></section>
 {reassurance.length>0&&<div className="wrap reassurance">{reassurance.map(t=><span key={t}>✓ {t}</span>)}</div>}</>;
}
