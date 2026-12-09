import type {WebsiteConfig} from "../../lib/yotion-website-config";
export function TeachingAreasSection({areas}:{areas:WebsiteConfig["teachingAreas"]}){
 const heading=areas.heading.trim();
 const coverageHeading=/^where and when we teach$/i.test(heading)?"Where we teach":heading||"Where we teach";
 return <article className="outcome" id="areas-covered"><h3>{coverageHeading}</h3><p className="sample-info">{areas.areas.length?areas.areas.join(", "):"Ask about pickup coverage in your area."}</p><p className="fine">Exact pickup coverage depends on your location and the lesson schedule. Ask before booking.</p></article>;
}
