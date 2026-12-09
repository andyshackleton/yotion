import {YotionCustomerHeader} from "../../../../components/YotionCustomerHeader";
import {db} from "../../../../lib/yotion-db";
import {LatePhotographs} from "./LatePhotographs";
import "../edit/setup.css";
export const dynamic="force-dynamic";
export const metadata={title:"Your photographs | Yotion",icons:{icon:"/yotion-icon.svg"},robots:{index:false,follow:false},referrer:"no-referrer" as const};
export default async function Page({searchParams}:{searchParams:Promise<{key?:string}>}){
 const token=(await searchParams).key??"";
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(token))return <main>This setup link is unavailable.</main>;
 const {data,error}=await db().rpc("yotion_read_order_setup",{p_token:token});
 if(error||!data?.[0])return <main>This setup link is unavailable.</main>;
 return <div className="customer-setup"><YotionCustomerHeader/><main><h1>Your photographs</h1><p>Add photographs without changing your submitted website details.</p><LatePhotographs token={token} websitePermission={data[0].details?.photo_permission==="yes"} aiPermission={data[0].details?.photo_ai_permission==="yes"}/><p><a href={(data[0].submitted_at?"/order/progress?key=":"/order/setup?key=")+encodeURIComponent(token)}>{data[0].submitted_at?"Return to website progress":"Return to website setup"}</a></p></main></div>;
}
