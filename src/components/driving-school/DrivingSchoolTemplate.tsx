"use client";
import {useState,useEffect,type ReactNode} from "react";
import {schoolFavicon} from "../../lib/yotion-school-favicon";
import {customSchoolPalette} from "../../lib/yotion-custom-palette";
import type {WebsiteConfig} from "../../lib/yotion-website-config";
import {sharedDrivingSchoolImages,isSharedSchoolMedia} from "../../lib/yotion-shared-school-media";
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
 useEffect(()=>{
  const root=document.documentElement;
  const previous=root.getAttribute("data-theme");
  root.setAttribute("data-theme",config.branding.colour);
  const palette=customSchoolPalette(config.branding.customColourHex);
  const saved=Object.keys(palette).map(key=>({key,value:root.style.getPropertyValue(key),priority:root.style.getPropertyPriority(key)}));
  for(const [key,value] of Object.entries(palette))root.style.setProperty(key,value);
  return ()=>{for(const {key,value,priority} of saved){if(value)root.style.setProperty(key,value,priority);else root.style.removeProperty(key)}if(previous===null)root.removeAttribute("data-theme");else root.setAttribute("data-theme",previous)};
 },[config.branding.colour,config.branding.customColourHex]);
 useEffect(()=>{
 const link=document.createElement("link");link.rel="icon";link.href=schoolFavicon(config.branding);
 const previous=Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[rel="icon"]'));
 previous.forEach(node=>node.remove());document.head.appendChild(link);
 return ()=>{link.remove();previous.forEach(node=>document.head.appendChild(node))};
 },[config.branding.schoolName,config.branding.colour,config.branding.customColourHex,config.branding.logoUrl]);
 const openAssistant=()=>setOpen(true);
 const sharedHero=isSharedSchoolMedia(config.hero.imageUrl)||(!config.hero.imageUrl&&!heroImage);
 const sharedPortrait=isSharedSchoolMedia(config.instructor.photoUrl)||(!config.instructor.photoUrl&&!instructorImage);
 return <><SchoolHeader config={config} onOpenAssistant={openAssistant}/><main id="home"><HeroSection config={config} imageUrl={heroImage||sharedDrivingSchoolImages.hero.url} imageAlt={sharedHero?sharedDrivingSchoolImages.hero.alt:config.hero.imageAlt} imageCaption={sharedHero?sharedDrivingSchoolImages.hero.caption:showcase?.heroPhotoCaption||config.hero.imageCaption} illustrative={sharedHero} reassurance={reassurance}/><LessonsSection config={config} showcase={showcase}/><InstructorSection instructor={config.instructor} imageUrl={instructorImage||sharedDrivingSchoolImages.instructor.url} imageCaption={sharedPortrait?sharedDrivingSchoolImages.instructor.caption:showcase?.instructorPhotoCaption||config.instructor.photoCaption} illustrative={sharedPortrait} showcase={!!showcase}/><LearnerStoriesSection reviews={config.reviews} instructorName={config.instructor.name} showcase={showcase}/><FAQSection faq={config.faq}/><EnquirySection contact={config.contact} form={form} showcaseNotice={showcase?.enquiryNotice}/>{privacyContent}</main><SchoolFooter config={config} description={footerDescription} privacyHref={privacyHref} showcase={showcase} onOpenAssistant={openAssistant}/><WebsiteAssistant config={config} open={open} onClose={()=>setOpen(false)}/></>;
}
