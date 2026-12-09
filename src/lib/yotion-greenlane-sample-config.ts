import type {WebsiteConfig} from "./yotion-website-config";

/** Fictional showcase fixture only. Never use as default customer content. */
export const greenlaneSampleConfig: WebsiteConfig = {
 version:1,
 footer:{description:"Patient automatic lessons. A clear plan. Your own pace."},
 seo:{title:"Greenlane Driving | Automatic driving lessons in Liverpool",description:"Friendly automatic driving lessons in Liverpool. Explore prices, areas and patient tuition, or ask the Greenlane assistant a quick question."},
 branding:{schoolName:"Greenlane Driving",colour:"green"},
 hero:{eyebrow:"AUTOMATIC DRIVING LESSONS IN LIVERPOOL",headline:"Your road to",headlineAccent:"feeling confident.",description:"A calm start. A clear plan. Lessons that move at your pace.\n\nWhether you're a complete beginner or finding your confidence again, let's talk about what would help you feel comfortable behind the wheel.",customIntro:true,primaryCtaLabel:"Ask about your first lesson",primaryCtaTarget:"#enquire",assistantCtaLabel:"Not sure where to start? Ask Greenlane"},
 lessons:{heading:"Simple lessons. Clear prices.",intro:"",items:[{id:"automatic",title:"Automatic lessons",price:"£38 / hour",description:"Build control, road awareness and everyday driving skills with a plan for each session."}]},
 instructor:{heading:"Hello, I'm Alex.",name:"Alex",biography:"I believe your lesson should feel like a place where you can ask questions, make mistakes and see yourself making progress.\n\nWe'll start by talking about your experience and what feels difficult. Then we'll build your confidence one manageable step at a time.",profileNoteHeading:"A note about this example",profileNote:"Alex and Greenlane Driving are fictional. Instructor credentials and photographs must be supplied before launch. The learner stories below demonstrate the testimonial layout; they are not genuine reviews."},
 teachingAreas:{heading:"Where we teach",areas:["Liverpool north and central areas, including Aintree, Walton and the city centre."],schedule:"Sample schedule: Tuesday and Thursday evenings, plus Saturday mornings.",workingHours:null,waitingListWelcome:true},
 reviews:{heading:"A little more confidence.\nA lot more independence.",items:[
 {id:"emma",theme:"FINDING CONFIDENCE",quote:"I was nervous about getting behind the wheel. Taking things one step at a time helped me stop worrying about every mistake and start noticing my progress.",attribution:"Emma Thompson",passDate:"September 2026"},
 {id:"james",theme:"A CLEAR PLAN",quote:"Knowing what we were working on made each lesson feel useful. I could ask questions without feeling rushed, and I understood what to practise next.",attribution:"James Wilson",passDate:"August 2026"},
 {id:"sophie",theme:"STARTING AGAIN",quote:"After a long break from lessons, I needed someone to meet me where I was. Going back over the basics helped driving feel manageable again.",attribution:"Sophie Evans",passDate:"July 2026"}]},
 faq:{heading:"It's okay to ask.",items:[
 {id:"nervous",question:"I'm nervous. Can I take things slowly?",answer:"The approach described here is patient and step by step, with time for questions and practice. Tell Alex what feels difficult in your enquiry so you can discuss your needs before agreeing lessons."},
 {id:"manual",question:"Do you teach manual?",answer:"This school offers automatic lessons only. If you need manual lessons, you will need a different instructor."},
 {id:"duration",question:"Can I take a one-hour lesson?",answer:"The example school usually offers two-hour sessions. Ask about alternative lengths before booking."},
 {id:"terms",question:"What are the cancellation and payment terms?",answer:"A live school should publish its actual notice period, charges and payment arrangements here, and confirm them before a learner books. No example policy is being sold or agreed in this demo."}]},
 contact:{heading:"Let's see what\ncould work for you.",description:"Share your area, experience and preferred lesson times. Prepare an enquiry with the useful details together. You can review and copy it before contacting an instructor.",email:""},
 assistant:{enabled:true}
};

/** Showcase-only disclosures and display copy outside the tenant configuration. */
export const greenlaneShowcase = {
 lessonPriceNote:"Illustrative price · Typically booked as a two-hour lesson.",
 scheduleNote:"This is an example of how I’d show my usual teaching times. On a live site, I’d confirm which lesson times are free when you get in touch.",
 reviewNotice:"Example names, testimonials and pass dates demonstrate the layout. They do not represent real learners, results or endorsements.",
 reviewAttributionNote:"Fictional learner, review and pass date",
 heroPhotoCaption:"Alex and his learner car · AI-generated example image",
 instructorPhotoCaption:"AI-generated example portrait",
 enquiryNotice:"This is a demonstration school. Use fictional details. The form prepares a message in your browser; it does not send it.",
 footerNotice:"Fictional demonstration school · Liverpool",
 footerDisclaimer:"No live instructor, bookings or payments."
} as const;
