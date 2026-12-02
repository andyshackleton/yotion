"use client";
import {useState} from "react";
import {BRAND_COLOURS,type WebsiteConfig} from "../../lib/yotion-website-config";
import {DrivingSchoolTemplate} from "../../components/driving-school/DrivingSchoolTemplate";
import {greenlaneSampleConfig,greenlaneShowcase} from "../../lib/yotion-greenlane-sample-config";
import {greenlaneHeroImage,greenlaneInstructorImage} from "../../lib/yotion-greenlane-sample-media";
import {SchoolEnquiryForm} from "../../components/driving-school/SchoolEnquiryForm";
import "../../components/driving-school/legacy-design.css";
import "../../components/driving-school/navigation.css";
export default function SampleWebsite(){
 const [colour,setColour]=useState<WebsiteConfig['branding']['colour']>(greenlaneSampleConfig.branding.colour);
 const config={...greenlaneSampleConfig,branding:{...greenlaneSampleConfig.branding,colour}};
 return <><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&display=swap" precedence="school-fonts"/><aside style={{display:"flex",alignItems:"center",justifyContent:"center",gap:16,flexWrap:"wrap",padding:"10px 20px",borderBottom:"1px solid var(--line)",background:"white"}}><a href="https://yotion.co.uk/">Back to Yotion</a><span>Fictional demonstration school</span><label style={{margin:0}} htmlFor="sample-colour">Try your colours</label><select id="sample-colour" style={{width:"auto",padding:8}} value={colour} onChange={e=>setColour(e.target.value as WebsiteConfig['branding']['colour'])}>{BRAND_COLOURS.map(c=><option key={c} value={c}>{c.charAt(0).toUpperCase()+c.slice(1)}</option>)}</select></aside><DrivingSchoolTemplate config={config} showcase={greenlaneShowcase} heroImage={greenlaneHeroImage} instructorImage={greenlaneInstructorImage} reassurance={["Calm, step-by-step learning","Automatic lessons","Clear prices before you book"]} footerDescription="Patient automatic lessons. A clear plan. Your own pace." form={<SchoolEnquiryForm/>}/></>;
}
