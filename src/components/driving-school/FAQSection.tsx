import type {WebsiteConfig} from "../../lib/yotion-website-config";
export function FAQSection({faq}:{faq:WebsiteConfig["faq"]}){
 return <section className="section" id="questions"><div className="wrap narrow"><div className="eyebrow">YOUR QUESTIONS</div><h2>{faq.heading}</h2><p>Here are a few things learners often want to know.</p>{faq.items.map(item=><details key={item.id}><summary>{item.question}</summary><p>{item.answer}</p></details>)}</div></section>;
}
