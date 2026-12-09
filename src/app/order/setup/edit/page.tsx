import {YotionCustomerHeader} from "../../../../components/YotionCustomerHeader";
import {redirect} from "next/navigation";
import {db} from "../../../../lib/yotion-db";
import {SetupForm} from "./SetupForm";
import "./setup.css";
export const dynamic="force-dynamic";
export const metadata={title:"Website setup | Yotion",icons:{icon:"/yotion-icon.svg"},robots:{index:false,follow:false},referrer:"no-referrer" as const};
export default async function Page({searchParams}:{searchParams:Promise<{key?:string;step?:string;saved?:string}>}){
 const q=await searchParams,token=q.key??"";
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(token))return <main>This setup link is unavailable.</main>;
 const {data,error}=await db().rpc("yotion_read_order_setup",{p_token:token});
 if(error)return <main>We couldn’t load website setup. Please try again.</main>;
 const order=data?.[0];
 if(!order)return <main>This setup link is unavailable.</main>;
 if(order.submitted_at)redirect("/order/setup?key="+encodeURIComponent(token));
 const conversion=await db().rpc("yotion_order_setup_is_conversion",{p_token:token});
 return <div className="customer-setup"><YotionCustomerHeader/><main><h1>Website setup</h1>{conversion.data===true?<><p>We’ve carried forward the information you supplied for your demonstration. Please check these details and complete anything missing.</p><p>Your existing website will be retained. Please provide your actual working hours, any genuine learner reviews and your public enquiry details so we can prepare it for launch.</p></>:<p>Share the details you’d like on your website. We’ll take care of the writing.</p>}{q.saved&&<p role="status">Progress saved. You can return using your private link.</p>}<SetupForm token={token} details={order.details??{}} initialStep={q.step??order.details?.setup_step}/></main></div>;
}
