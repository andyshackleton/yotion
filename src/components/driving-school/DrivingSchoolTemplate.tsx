"use client";
import "./textured-hero.css";
import {useState,useEffect,type ReactNode} from "react";
import {schoolFavicon} from "../../lib/yotion-school-favicon";
import {customSchoolPalette} from "../../lib/yotion-custom-palette";
import type {WebsiteConfig} from "../../lib/yotion-website-config";
import {sharedDrivingSchoolImages,isSharedSchoolMedia,sharedMediaId} from "../../lib/yotion-shared-school-media";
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
export function DrivingSchoolTemplate({config,form,showcase,heroImage,instructorImage,privacyHref,privacyContent,reassurance,footerDescription,texturedHero=true}:{config:WebsiteConfig;form:ReactNode;showcase?:Showcase;heroImage?:string;instructorImage?:string;privacyHref?:string;privacyContent?:ReactNode;reassurance?:string[];footerDescription?:string;texturedHero?:boolean}){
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
 const managedHero=!!sharedMediaId(config.hero.imageUrl);
 const managedPortrait=!!sharedMediaId(config.instructor.photoUrl);
 const sharedHero=managedHero||isSharedSchoolMedia(config.hero.imageUrl)||(!!showcase&&!config.hero.imageUrl&&!heroImage);
 const sharedPortrait=managedPortrait||isSharedSchoolMedia(config.instructor.photoUrl)||(!!showcase&&!config.instructor.photoUrl&&!instructorImage);
 return <>{config.announcement?.trim()&&<aside aria-label="Website announcement" style={{background:"#203a34",color:"#fff",textAlign:"center",padding:"10px 20px",fontSize:"0.875rem",lineHeight:1.5,overflowWrap:"anywhere"}}>{config.announcement}</aside>}<SchoolHeader config={config} onOpenAssistant={openAssistant}/><main id="home"><HeroSection config={config} textured={texturedHero} imageUrl={heroImage||(showcase?sharedDrivingSchoolImages.hero.url:undefined)} imageAlt={managedHero?config.hero.imageAlt||sharedDrivingSchoolImages.hero.alt:sharedHero?sharedDrivingSchoolImages.hero.alt:config.hero.imageAlt} imageCaption={managedHero?[config.hero.imageCaption,sharedDrivingSchoolImages.hero.caption].filter(Boolean).join(" · "):sharedHero?sharedDrivingSchoolImages.hero.caption:showcase?.heroPhotoCaption||config.hero.imageCaption} illustrative={sharedHero} reassurance={reassurance}/><LessonsSection config={config} showcase={showcase}/><InstructorSection instructor={config.instructor} imageUrl={instructorImage||(showcase?sharedDrivingSchoolImages.instructor.url:undefined)} imageCaption={managedPortrait?[config.instructor.photoCaption,sharedDrivingSchoolImages.instructor.caption].filter(Boolean).join(" · "):sharedPortrait?sharedDrivingSchoolImages.instructor.caption:showcase?.instructorPhotoCaption||config.instructor.photoCaption} imageAlt={managedPortrait?config.instructor.photoAlt:undefined} illustrative={sharedPortrait} showcase={!!showcase}/><LearnerStoriesSection reviews={config.reviews} instructorName={config.instructor.name} showcase={showcase}/><FAQSection faq={config.faq}/><EnquirySection contact={config.contact} form={form} showcaseNotice={showcase?.enquiryNotice}/>{privacyContent}</main><SchoolFooter config={config} description={footerDescription} privacyHref={privacyHref} showcase={showcase} onOpenAssistant={openAssistant}/><WebsiteAssistant config={config} open={open} onClose={()=>setOpen(false)}/></>;
}
