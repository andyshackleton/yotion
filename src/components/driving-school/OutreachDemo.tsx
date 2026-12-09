import { DrivingSchoolTemplate } from "./DrivingSchoolTemplate";
import { SchoolEnquiryForm } from "./SchoolEnquiryForm";
import { outreachEnquiryLabel } from "../../lib/yotion-outreach";
import type { WebsiteConfig } from "../../lib/yotion-website-config";
import "./legacy-design.css";
import "./navigation.css";

export function OutreachDemo({ config, adminBack }: { config: WebsiteConfig; adminBack?: string }) {
  const demoConfig = config.hero.primaryCtaLabel === "Preview the enquiry section"
    ? { ...config, hero: { ...config.hero, primaryCtaLabel: outreachEnquiryLabel } }
    : config;
  return <>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&display=swap" precedence="school-fonts" />
    {adminBack && <nav aria-label="Admin preview" style={{ padding: "12px 20px", background: "#fff" }}>
      <a href={adminBack}>Back to outreach workspace</a>
    </nav>}
    <DrivingSchoolTemplate config={demoConfig} form={<SchoolEnquiryForm />} />
  </>;
}
