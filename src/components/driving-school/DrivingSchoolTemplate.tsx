"use client";
import {useState,type ReactNode} from "react";
import type {WebsiteConfig} from "../../lib/yotion-website-config";
import {SchoolHeader} from "./SchoolHeader";
import {HeroSection} from "./HeroSection";
import {LessonsSection} from "./LessonsSection";
import {InstructorSection} from "./InstructorSection";
import {LearnerStoriesSection} from "./LearnerStoriesSection";
import {FAQSection} from "./FAQSection";
import {EnquirySection} from "./EnquirySection";
import {SchoolFooter} from "./SchoolFooter";
import {WebsiteAssistant} from "./WebsiteAssistant";
type Showcase={lessonPriceNote:string;scheduleNote:string;reviewNotice:string;reviewAttributionNote:string;heroPhotoCaption:string;instructorPhotoCaption:string;enquiryNotice:string;footerNotice:string;footerDisclaimer:string};
export function DrivingSchoolTemplate({config,form,showcase,heroImage,instructorImage,privacyHref,privacyContent,reassurance,footerDescription}:{config:WebsiteConfig;form:ReactNode;showcase?:Showcase;heroImage?:string;instructorImage?:string;privacyHref?:string;privacyContent?:ReactNode;reassurance?:string[];footerDescription?:string}){
 const [open,setOpen]=useState(false);
 const openAssistant=()=>setOpen(true);
 return <><SchoolHeader config={config} onOpenAssistant={openAssistant}/><main id="home"><HeroSection config={config} imageUrl={heroImage} imageCaption={showcase?.heroPhotoCaption} reassurance={reassurance}/><LessonsSection config={config} showcase={showcase}/><InstructorSection instructor={config.instructor} imageUrl={instructorImage} imageCaption={showcase?.instructorPhotoCaption} showcase={!!showcase}/><LearnerStoriesSection reviews={config.reviews} instructorName={config.instructor.name} showcase={showcase}/><FAQSection faq={config.faq}/><EnquirySection contact={config.contact} form={form} showcaseNotice={showcase?.enquiryNotice}/>{privacyContent}</main><SchoolFooter config={config} description={footerDescription} privacyHref={privacyHref} showcase={showcase} onOpenAssistant={openAssistant}/><WebsiteAssistant config={config} open={open} onClose={()=>setOpen(false)}/></>;
}
