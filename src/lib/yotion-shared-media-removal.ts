import "server-only";
import {db} from "./yotion-db";
import {SHARED_MEDIA_BUCKET} from "./yotion-shared-media-repository";

const validPath=/^shared\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/;
async function cleanup(path:string):Promise<boolean>{
 if(!validPath.test(path))throw Error("Invalid shared media cleanup path");
 const client=db();
 const {error}=await client.storage.from(SHARED_MEDIA_BUCKET).remove([path]);
 if(error)throw error;
 const completed=await client.rpc("yotion_complete_shared_media_cleanup",{p_path:path});
 if(completed.error)throw completed.error;
 return true;
}
export async function deleteSharedMedia(id:string):Promise<{deleted:boolean;cleanupPending:boolean}>{
 const {data,error}=await db().rpc("yotion_admin_delete_shared_media",{p_id:id});
 if(error)throw error;
 if(typeof data!=="string"||!data)return {deleted:false,cleanupPending:false};
 try{await cleanup(data);return {deleted:true,cleanupPending:false};}
 catch(e){console.error("Shared media cleanup pending",e);return {deleted:true,cleanupPending:true};}
}
export async function retrySharedMediaCleanup(){
 const {data,error}=await db().rpc("yotion_list_shared_media_cleanup");
 if(error)throw error;
 if(!Array.isArray(data))throw Error("Invalid shared media cleanup queue");
 let completed=0,failed=0;
 for(const path of data){
  try{await cleanup(path);completed++;}
  catch(e){failed++;console.error("Shared media cleanup retry failed",e);}
 }
 return {attempted:data.length,completed,failed};
}
