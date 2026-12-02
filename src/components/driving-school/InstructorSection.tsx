import type {WebsiteConfig} from "../../lib/yotion-website-config";
const stages=[
 ["A quick introduction","Talk through your experience, licence and goals."],
 ["Get comfortable with the car","Learn the controls and agree a suitable starting point."],
 ["Leave knowing what comes next","Review the session and discuss your next lesson."]
];
export function InstructorSection({instructor,imageUrl,imageCaption,imageAlt,showcase=false,illustrative=false}:{instructor:WebsiteConfig["instructor"];imageUrl?:string;imageCaption?:string;imageAlt?:string;showcase?:boolean;illustrative?:boolean}){
 const image=instructor.photoUrl||imageUrl;
 const profileHeading=instructor.profileNoteHeading?.trim();
 const profileText=instructor.profileNote?.trim();
 return <section className="section soft" id="instructor"><div className="wrap example-grid"><div><div className="instructor-intro">
 {image?<figure className="instructor-portrait"><div className="face-circle"><img src={image} width={1536} height={1024} alt={imageAlt??(illustrative?"Illustrative instructor portrait":instructor.photoAlt??(instructor.name?"Portrait of "+instructor.name:"Your driving instructor"))} loading="lazy"/></div>{imageCaption&&<figcaption>{imageCaption}</figcaption>}</figure>:null}
 <div className="instructor-copy"><div className="eyebrow">MEET YOUR INSTRUCTOR</div><h2>{instructor.heading}</h2>
 {instructor.biography.split(/\r?\n[ \t]*\r?\n/).filter(Boolean).map((p,i)=><p key={i}>{p}</p>)}
 {(profileHeading||profileText)&&<div className="sample-profile">{profileHeading&&<strong>{profileHeading}</strong>}{profileText&&<div style={{whiteSpace:"pre-wrap"}}>{profileText}</div>}</div>}
 </div></div></div><div className="journey"><h3>Your first lesson, explained.</h3>{stages.map(([title,description],i)=><div className="journey-stage" key={title}><span className="symbol">{i+1}</span><div><strong>{title}</strong><p>{description}</p></div></div>)}</div></div></section>;
}
