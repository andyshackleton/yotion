import "server-only";
import sharp from "sharp";
export const MAX_UPLOAD=4*1024*1024;
export async function optimiseWebsiteImage(file:File,logo=false){
 if(!file.size||file.size>MAX_UPLOAD)throw Error("Choose an image under 4 MiB.");
 const source=sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:40000000,failOn:"error"});
 const meta=await source.metadata();
 if(!meta.format||!["jpeg","png","webp"].includes(meta.format)||(meta.pages||1)>1)throw Error("Choose a JPEG, PNG or WebP photograph.");
 const {data,info}=await source.rotate().resize({width:1920,height:1920,fit:"inside",withoutEnlargement:true}).webp(logo?{lossless:true}:{quality:82}).toBuffer({resolveWithObject:true});
 if(data.length>MAX_UPLOAD)throw Error("Optimised image is too large.");
 return {data,info};
}
