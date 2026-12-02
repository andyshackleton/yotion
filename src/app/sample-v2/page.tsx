import {DrivingSchoolTemplate} from "../../components/driving-school/DrivingSchoolTemplate";
import {greenlaneSampleConfig,greenlaneShowcase} from "../../lib/yotion-greenlane-sample-config";
import {greenlaneHeroImage,greenlaneInstructorImage} from "../../lib/yotion-greenlane-sample-media";
import {SchoolEnquiryForm} from "../../components/driving-school/SchoolEnquiryForm";
import "../../components/driving-school/legacy-design.css";
import "../../components/driving-school/navigation.css";
export const metadata={title:"Greenlane Driving — component preview",robots:{index:false,follow:false}};
export default function Page(){
 return <><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&display=swap" precedence="school-fonts"/><DrivingSchoolTemplate config={greenlaneSampleConfig} showcase={greenlaneShowcase} heroImage={greenlaneHeroImage} instructorImage={greenlaneInstructorImage} reassurance={["Calm, step-by-step learning","Automatic lessons","Clear prices before you book"]} footerDescription="Patient automatic lessons. A clear plan. Your own pace." form={<SchoolEnquiryForm/>}/></>;
}
