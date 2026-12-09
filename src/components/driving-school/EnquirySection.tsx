import type {ReactNode} from "react";
import type {WebsiteConfig} from "../../lib/yotion-website-config";
/** The host supplies the existing enquiry form and its delivery adapter.
 * Never substitute a sample form for a live delivery workflow. */
export function EnquirySection({contact,form,showcaseNotice}:{contact:WebsiteConfig["contact"];form:ReactNode;showcaseNotice?:string}){
 return <section className="section soft" id="enquire"><div className="wrap form-layout"><div><div className="eyebrow">ONE SMALL NEXT STEP</div><h2>{contact.heading.split(/\r?\n/).map((line,i)=><span key={i}>{i>0&&<br/>}{line}</span>)}</h2><p>{contact.description}</p><div className="side-note"><strong>What happens next?</strong><p>When you enquire about lessons, I’ll let you know if I teach in your area and what times I have available. We can chat about what you’d like help with, and I’ll explain how lessons work before you book.</p></div>{showcaseNotice&&<p className="fine">{showcaseNotice}</p>}</div>{form}</div></section>;
}
